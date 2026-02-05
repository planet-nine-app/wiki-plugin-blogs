# wiki-plugin-blogs - Developer Documentation

A Federated Wiki plugin implementing the Service-Bundling Plugin Pattern for distributed blog publishing using the Caniblog feed specification.

**Part of**: [The Advancement](./THE-ADVANCEMENT.md) - See the full vision for rebuilding platforms for communities.

**This Document**: Technical implementation details for developers. For the broader vision and roadmap, see [THE-ADVANCEMENT.md](./THE-ADVANCEMENT.md).

## Architecture Overview

Blogs follows the Service-Bundling Plugin Pattern like mutopia and books, but for blog post publishing.

### Key Differences from Books/Mutopia

| Aspect | Mutopia (Music) | Books | Blogs |
|--------|----------------|-------|-------|
| Feed Spec | Canimus (RSS) | Canipub (JSON) | Caniblog (JSON) |
| Content Type | Audio files | E-book files | Text content |
| Input | ZIP archive | File upload | Text editor |
| Formats | MP3, FLAC, etc. | EPUB, PDF, MOBI | Markdown, HTML |
| Processing | Parse RSS | Extract metadata | Convert formats |
| Port | 6030 | 6040 | 6050 |

## Integration with Sanora

Blogs uses Sanora's product API to store blog posts:

### 1. Create Product for Post

```javascript
PUT /user/:uuid/product/:title

Body: {
  timestamp,
  pubKey,
  signature,
  description: "Post summary",
  price: 0, // or actual price for paid posts
  category: "blog",
  tags: "tag1,tag2,tag3",
  metadata: {
    format: "markdown",
    readingTime: "5 min",
    wordCount: 1247,
    slug: "post-title",
    published: "2026-02-05T12:00:00Z",
    author: "Author Name",
    content: {
      html: "<h1>Title</h1>...",
      markdown: "# Title\n...",
      text: "Title..."
    },
    tags: ["tag1", "tag2"],
    status: "published",
    visibility: "public"
  }
}
```

### 2. Query Feed via Caniblog

```javascript
GET /feeds/posts/:uuid

Returns: Caniblog-formatted JSON feed
```

## Content Processing Pipeline

```
User enters content (Markdown or HTML)
  ↓
Server: Determine format
  ├─ If Markdown:
  │   ├─ Convert to HTML (marked)
  │   ├─ Sanitize HTML (sanitize-html)
  │   └─ Generate plain text
  └─ If HTML:
      ├─ Sanitize HTML (sanitize-html)
      ├─ Convert to Markdown (turndown)
      └─ Generate plain text
  ↓
Calculate metadata
  ├─ Word count
  ├─ Reading time (200 WPM)
  └─ Generate slug
  ↓
Upload to Sanora as product
  ↓
Return success with metadata
```

## Dependencies and Their Purposes

### marked
Converts Markdown to HTML:

```javascript
const marked = require('marked');

// Configure for safety
marked.setOptions({
  headerIds: true,
  mangle: false,
  breaks: true,
  gfm: true // GitHub Flavored Markdown
});

const html = marked.parse(markdown);
```

### turndown
Converts HTML to Markdown:

```javascript
const TurndownService = require('turndown');

const turndownService = new TurndownService({
  headingStyle: 'atx',     // Use # headings
  codeBlockStyle: 'fenced' // Use ``` code blocks
});

const markdown = turndownService.turndown(html);
```

### sanitize-html
Prevents XSS attacks by sanitizing HTML:

```javascript
const sanitizeHtml = require('sanitize-html');

const clean = sanitizeHtml(userHtml, {
  allowedTags: sanitizeHtml.defaults.allowedTags.concat([
    'img', 'h1', 'h2', 'h3'
  ]),
  allowedAttributes: {
    ...sanitizeHtml.defaults.allowedAttributes,
    img: ['src', 'alt', 'title'],
    a: ['href', 'rel', 'target']
  },
  allowedSchemes: ['http', 'https', 'mailto']
});
```

## Helper Functions

### Calculate Reading Time

```javascript
function calculateReadingTime(text) {
  const wordsPerMinute = 200;
  const words = text.trim().split(/\s+/).length;
  const minutes = Math.ceil(words / wordsPerMinute);
  return `${minutes} min`;
}
```

### Generate URL Slug

```javascript
function generateSlug(title) {
  return title
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')   // Remove special chars
    .replace(/\s+/g, '-')        // Spaces to hyphens
    .replace(/-+/g, '-')         // Collapse hyphens
    .substring(0, 100);          // Limit length
}
```

## API Endpoints

### POST /plugin/blogs/publish

Publish a new blog post.

**Request:**
```json
{
  "title": "Post Title",
  "author": "Author Name",
  "content": "# Post Content\n\nWrite here...",
  "format": "markdown",
  "tags": "tag1, tag2, tag3",
  "categories": "Category1, Category2",
  "summary": "Brief summary",
  "visibility": "public",
  "accessModel": "free",
  "price": 0
}
```

**Response:**
```json
{
  "success": true,
  "post": {
    "id": "product_id",
    "title": "Post Title",
    "slug": "post-title",
    "author": "Author Name",
    "summary": "Brief summary",
    "readingTime": "5 min",
    "wordCount": 1247,
    "format": "markdown",
    "tags": ["tag1", "tag2", "tag3"],
    "categories": ["Category1", "Category2"],
    "url": "http://localhost:7243/products/uuid/Post%20Title",
    "published": "2026-02-05T12:00:00.000Z"
  }
}
```

### GET /plugin/blogs/feed

Get all published posts.

**Request:**
```
GET /plugin/blogs/feed
```

**Response:**
```json
{
  "success": true,
  "posts": [
    {
      "type": "post",
      "title": "Post Title",
      "authors": [{"name": "Author Name"}],
      "published-date": "2026-02-05T12:00:00Z",
      "summary": "Brief summary",
      "reading-time": "5 min",
      "tags": ["tag1", "tag2"]
    }
  ]
}
```

### POST /plugin/blogs/upload-image

Upload image for use in posts (future enhancement).

**Request:**
```
Content-Type: multipart/form-data

image: File
```

**Response:**
```json
{
  "success": true,
  "url": "/plugin/blogs/images/filename.jpg",
  "filename": "original.jpg"
}
```

## Client-Side Editor

The SVG-based UI includes a built-in editor:

```javascript
<textarea id="post-content"
          placeholder="Write your post..."
          style="font-family: monospace;">
</textarea>

<button id="format-markdown">Markdown</button>
<button id="format-html">HTML</button>
```

**Features:**
- Format toggle (Markdown ↔ HTML)
- Real-time preview (future)
- Auto-save drafts (future)
- Image upload (future)

## Caniblog Feed Implementation

Sanora's `/feeds/posts/:uuid` endpoint:

1. Queries all products for user
2. Filters products where `category === 'blog'`
3. Converts each product to Caniblog post format
4. Returns JSON feed

**Conversion Function** (in Sanora):

```javascript
function productToScribusPost(product, baseUrl) {
  const metadata = product.metadata || {};

  return {
    type: 'post',
    title: product.title,
    uid: product.productId,
    summary: metadata.summary || product.description,
    'published-date': metadata.published,
    'reading-time': metadata.readingTime,
    'word-count': metadata.wordCount,
    authors: [{ name: metadata.author || 'Unknown' }],
    tags: metadata.tags || [],
    categories: metadata.categories || [],
    content: {
      html: metadata.content?.html,
      markdown: metadata.content?.markdown,
      text: metadata.content?.text
    },
    url: `${baseUrl}/products/${product.uuid}/${product.title}`,
    status: metadata.status || 'published',
    visibility: metadata.visibility || 'public'
  };
}
```

## Error Handling

### Content Validation

```javascript
if (!postData.title || !postData.content) {
  return res.status(400).json({
    success: false,
    error: 'Title and content are required'
  });
}
```

### Sanora Connection Errors

```javascript
try {
  await loadBlogsCredentials();
} catch (err) {
  console.error('[blogs] Failed to load credentials:', err);
  console.error('[blogs] Is Sanora running on port', SANORA_PORT, '?');
  throw err;
}
```

### HTML Sanitization Errors

```javascript
try {
  html = sanitizeContent(html);
} catch (err) {
  console.error('[blogs] Sanitization failed:', err);
  // Fall back to plain text
  html = '<p>' + plainText + '</p>';
}
```

## Testing

### Manual Testing

```bash
# 1. Start wiki with allyabase
wiki --port 3000

# 2. Launch allyabase (includes Sanora)
curl -X POST http://localhost:3000/plugin/allyabase/launch

# 3. Wait for services
sleep 60

# 4. Publish test post
curl -X POST http://localhost:3000/plugin/blogs/publish \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Post",
    "author": "Test Author",
    "content": "# Hello\n\nThis is a test!",
    "format": "markdown",
    "tags": "test, demo"
  }'

# 5. Check feed
curl http://localhost:3000/plugin/blogs/feed

# 6. Query Caniblog feed directly
curl http://localhost:7243/feeds/posts/USER_UUID
```

### Unit Testing (Future)

```javascript
// Test Markdown conversion
describe('Markdown to HTML', () => {
  it('should convert markdown to HTML', () => {
    const html = marked.parse('# Hello\n\n**Bold**');
    expect(html).toContain('<h1>Hello</h1>');
    expect(html).toContain('<strong>Bold</strong>');
  });
});

// Test sanitization
describe('HTML sanitization', () => {
  it('should remove script tags', () => {
    const dirty = '<p>Text</p><script>alert("xss")</script>';
    const clean = sanitizeContent(dirty);
    expect(clean).not.toContain('<script>');
  });
});

// Test reading time
describe('Reading time calculation', () => {
  it('should calculate correct reading time', () => {
    const text = 'word '.repeat(400);
    const time = calculateReadingTime(text);
    expect(time).toBe('2 min');
  });
});
```

## Future Enhancements

### Phase 2: Enhanced Editor
- WYSIWYG editor (TinyMCE or Quill)
- Live Markdown preview
- Image drag-and-drop
- Draft auto-save
- Post scheduling

### Phase 3: Blog Features
- Series support (multi-part posts)
- Featured images
- Related posts
- Full-text search
- Post analytics

### Phase 4: Engagement
- Comments system
- Reactions (like, love, insightful)
- View counts
- Social sharing buttons
- Newsletter integration

### Phase 5: Federation
- WebMention support
- Cross-blog references
- Syndication tracking (Medium, Dev.to)
- Author discovery
- Federated comments

## Security Considerations

### XSS Prevention

All user-provided HTML is sanitized:

```javascript
const sanitized = sanitizeHtml(userInput, {
  allowedTags: [...],
  allowedAttributes: {...},
  allowedSchemes: ['http', 'https']
});
```

### Authentication

- **Owner-only Publishing**: Uses `app.securityhandler.isAuthorized()`
- **Sessionless Signatures**: All Sanora API calls use crypto signatures
- **Credential Storage**: Stored in `.blogs-credentials.json` (git-ignored)

### Content Injection

Markdown and HTML are processed server-side to prevent client-side injection.

## Port Allocation

Following The Advancement's port standardization:

- **6010**: linkitylink
- **6020**: allyabase (planned)
- **6030**: mutopia (music)
- **6040**: books
- **6050**: blogs 📝 ← This plugin

## Related Documentation

- [The Advancement](./THE-ADVANCEMENT.md) - Vision for community-owned platforms
- [Caniblog Specification](../../allyabase/specs/caniblog.md) - Blog feed format
- [Canipub Specification](../../allyabase/specs/canipub.md) - Book feed format
- [Sanora CLAUDE.md](../../sanora/CLAUDE.md) - Product hosting service
- [Books CLAUDE.md](../wiki-plugin-books/CLAUDE.md) - Similar pattern

## Contributing

Blogs is an open-source project. Contributions welcome:

1. **Issues**: Report bugs or suggest features
2. **Pull Requests**: Implement enhancements
3. **Documentation**: Improve guides and examples
4. **Testing**: Add unit tests and integration tests

---

**Built with 💚 for The Advancement**
