(function() {
const http = require('http');
const httpProxy = require('http-proxy');
const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');
const multer = require('multer');
const FormData = require('form-data');
const sessionless = require('sessionless-node');
const marked = require('marked');
const TurndownService = require('turndown');
const sanitizeHtml = require('sanitize-html');

// Service ports (from allyabase)
const SANORA_PORT = 7243;  // Blog post storage

// Blogs plugin credentials
let blogsKeys = null;
let blogsUser = null;

// Path to store credentials
const CREDENTIALS_FILE = path.join(__dirname, '../.blogs-credentials.json');

// Configure multer for image uploads
const upload = multer({
  dest: '/tmp/blogs-uploads/',
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB max for images
  }
});

// Configure marked for safe HTML generation
marked.setOptions({
  headerIds: true,
  mangle: false,
  breaks: true,
  gfm: true
});

// Configure Turndown for HTML to Markdown conversion
const turndownService = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced'
});

/**
 * Load or create Blogs plugin's Sanora credentials
 */
async function loadBlogsCredentials() {
  // Try to load existing credentials
  if (fs.existsSync(CREDENTIALS_FILE)) {
    try {
      const data = fs.readFileSync(CREDENTIALS_FILE, 'utf8');
      const creds = JSON.parse(data);

      // Setup sessionless with these keys
      sessionless.getKeys = () => creds.keys;
      blogsKeys = creds.keys;
      blogsUser = creds.user;

      console.log('[blogs] Loaded existing Sanora credentials');
      console.log('[blogs] UUID:', blogsUser.uuid);
      return;
    } catch (err) {
      console.warn('[blogs] Failed to load credentials:', err.message);
    }
  }

  // Create new Sanora user account for blogs
  console.log('[blogs] Creating new Sanora user...');

  const timestamp = Date.now().toString();
  const keys = await sessionless.generateKeys(() => {}, () => null);
  const pubKey = keys.pubKey;
  const message = timestamp + pubKey;
  const signature = await sessionless.sign(message, keys.privateKey);

  const response = await fetch(`http://localhost:${SANORA_PORT}/user/create`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      timestamp,
      pubKey,
      signature
    })
  });

  const user = await response.json();

  if (user.error) {
    throw new Error(`Failed to create Sanora user: ${user.error}`);
  }

  blogsKeys = keys;
  blogsUser = user;

  // Save credentials
  fs.writeFileSync(CREDENTIALS_FILE, JSON.stringify({
    keys,
    user
  }, null, 2));

  // Setup sessionless
  sessionless.getKeys = () => keys;

  console.log('[blogs] Created new Sanora user');
  console.log('[blogs] UUID:', user.uuid);
}

/**
 * Sanitize HTML content
 */
function sanitizeContent(html) {
  return sanitizeHtml(html, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img', 'h1', 'h2', 'h3', 'figure', 'figcaption']),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      img: ['src', 'alt', 'title', 'width', 'height'],
      a: ['href', 'name', 'target', 'rel'],
      '*': ['class', 'id']
    },
    allowedSchemes: ['http', 'https', 'mailto']
  });
}

/**
 * Calculate reading time
 */
function calculateReadingTime(text) {
  const wordsPerMinute = 200;
  const words = text.trim().split(/\s+/).length;
  const minutes = Math.ceil(words / wordsPerMinute);
  return `${minutes} min`;
}

/**
 * Generate slug from title
 */
function generateSlug(title) {
  return title
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .substring(0, 100);
}

/**
 * Upload blog post to Sanora
 */
async function uploadPostToSanora(postData) {
  console.log('[blogs] Uploading post to Sanora:', postData.title);

  if (!blogsUser || !blogsKeys) {
    throw new Error('Blogs credentials not loaded');
  }

  const uuid = blogsUser.uuid;
  const title = postData.title;
  const timestamp = Date.now().toString();

  // Prepare content in multiple formats
  let html, markdown, plainText;

  if (postData.format === 'markdown') {
    markdown = postData.content;
    html = marked.parse(markdown);
    html = sanitizeContent(html);
    plainText = markdown.replace(/[#*_`\[\]]/g, '');
  } else {
    html = sanitizeContent(postData.content);
    markdown = turndownService.turndown(html);
    plainText = html.replace(/<[^>]*>/g, '');
  }

  // Calculate reading time
  const readingTime = calculateReadingTime(plainText);
  const wordCount = plainText.trim().split(/\s+/).length;

  // Create description for Sanora
  const description = postData.summary || plainText.substring(0, 200) + '...';
  const price = postData.price || 0;

  // Build tags
  const tags = [
    'blog',
    'post',
    ...(postData.tags || []),
    ...(postData.categories || [])
  ].join(',').toLowerCase();

  // Step 1: Create product for the post
  const message = timestamp + uuid + title + description + price;
  const signature = await sessionless.sign(message);

  const createResponse = await fetch(`http://localhost:${SANORA_PORT}/user/${uuid}/product/${encodeURIComponent(title)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      timestamp,
      pubKey: blogsKeys.pubKey,
      signature,
      description,
      price,
      category: 'blog',
      tags,
      metadata: {
        format: postData.format,
        readingTime,
        wordCount,
        slug: generateSlug(title),
        published: new Date().toISOString(),
        author: postData.author || 'Unknown Author',
        summary: postData.summary || description,
        content: {
          html,
          markdown,
          text: plainText
        },
        tags: postData.tags || [],
        categories: postData.categories || [],
        status: 'published',
        visibility: postData.visibility || 'public',
        accessModel: postData.accessModel || 'free'
      }
    })
  });

  const product = await createResponse.json();

  if (product.error) {
    throw new Error(`Failed to create product: ${product.error}`);
  }

  console.log('[blogs] Created post:', product.productId);

  // Return post info
  return {
    id: product.productId,
    title: postData.title,
    slug: generateSlug(title),
    author: postData.author || 'Unknown Author',
    summary: postData.summary || description,
    readingTime,
    wordCount,
    format: postData.format,
    tags: postData.tags || [],
    categories: postData.categories || [],
    url: `http://localhost:${SANORA_PORT}/products/${uuid}/${encodeURIComponent(title)}`,
    published: new Date().toISOString()
  };
}

async function startServer(params) {
  const app = params.app;

  console.log('📝 wiki-plugin-blogs starting...');

  // Load or create Sanora credentials
  try {
    await loadBlogsCredentials();
  } catch (err) {
    console.error('[blogs] Failed to load credentials:', err);
    console.error('[blogs] Is Sanora running on port', SANORA_PORT, '?');
    throw err;
  }

  // Owner middleware
  const owner = function (req, res, next) {
    if (!app.securityhandler.isAuthorized(req)) {
      return res.status(401).send('must be owner');
    }
    return next();
  };

  // Create proxy for Sanora
  const proxy = httpProxy.createProxyServer({});

  proxy.on('error', function(err, req, res) {
    console.error('[blogs PROXY ERROR]', err.message);
    res.writeHead(503, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      error: 'Service not available',
      message: err.message,
      hint: 'Is allyabase running?'
    }));
  });

  /**
   * Create/publish blog post
   * POST /plugin/blogs/publish
   */
  app.post('/plugin/blogs/publish', owner, async function(req, res) {
    try {
      const postData = {
        title: req.body.title,
        content: req.body.content,
        format: req.body.format || 'markdown', // 'markdown' or 'html'
        author: req.body.author,
        summary: req.body.summary,
        tags: req.body.tags ? req.body.tags.split(',').map(t => t.trim()) : [],
        categories: req.body.categories ? req.body.categories.split(',').map(c => c.trim()) : [],
        visibility: req.body.visibility || 'public',
        accessModel: req.body.accessModel || 'free',
        price: req.body.price ? parseFloat(req.body.price) : 0
      };

      if (!postData.title || !postData.content) {
        return res.status(400).json({
          success: false,
          error: 'Title and content are required'
        });
      }

      console.log('[blogs] Publishing post:', postData.title);

      // Upload to Sanora
      const result = await uploadPostToSanora(postData);

      res.json({
        success: true,
        post: result
      });

    } catch (err) {
      console.error('[blogs] Publish error:', err);

      res.status(500).json({
        success: false,
        error: err.message,
        stack: err.stack
      });
    }
  });

  /**
   * Get blog feed (all posts)
   * GET /plugin/blogs/feed
   */
  app.get('/plugin/blogs/feed', async function(req, res) {
    try {
      if (!blogsUser) {
        return res.json({
          success: true,
          posts: []
        });
      }

      // Query Sanora's blog feed for this user
      const feedResponse = await fetch(`http://localhost:${SANORA_PORT}/feeds/posts/${blogsUser.uuid}`);
      const feed = await feedResponse.json();

      if (feed.error) {
        throw new Error(feed.error);
      }

      const posts = feed.items || [];

      res.json({
        success: true,
        posts: posts
      });
    } catch (err) {
      console.error('[blogs] Feed error:', err);
      res.status(500).json({
        success: false,
        error: err.message
      });
    }
  });

  /**
   * Upload image for blog post
   * POST /plugin/blogs/upload-image
   */
  app.post('/plugin/blogs/upload-image', owner, upload.single('image'), async function(req, res) {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          error: 'No image uploaded'
        });
      }

      // For now, return a placeholder
      // In the future, this would upload to Sanora
      const imageUrl = `/plugin/blogs/images/${req.file.filename}`;

      res.json({
        success: true,
        url: imageUrl,
        filename: req.file.originalname
      });

    } catch (err) {
      console.error('[blogs] Image upload error:', err);

      // Clean up on error
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      res.status(500).json({
        success: false,
        error: err.message
      });
    }
  });

  /**
   * Proxy to Sanora (blog post storage)
   * GET/POST /plugin/blogs/sanora/*
   */
  app.all('/plugin/blogs/sanora/*', function(req, res) {
    const targetPath = req.url.replace('/plugin/blogs/sanora', '');
    req.url = targetPath;

    proxy.web(req, res, {
      target: `http://localhost:${SANORA_PORT}`,
      changeOrigin: true
    });
  });

  console.log('✅ wiki-plugin-blogs ready!');
  console.log('📍 Routes:');
  console.log('   POST /plugin/blogs/publish - Publish blog post');
  console.log('   GET /plugin/blogs/feed - Get blog feed');
  console.log('   POST /plugin/blogs/upload-image - Upload image');
  console.log('   /plugin/blogs/sanora/* -> http://localhost:' + SANORA_PORT + '/*');
}

module.exports = { startServer };
}).call(this);
