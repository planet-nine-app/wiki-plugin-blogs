(function() {

  window.plugins.blogs = {
    emit: function($item, item) {
      const div = $item[0];

      // Render SVG-based UI
      div.innerHTML = `
        <div style="width: 100%; max-width: 900px; margin: 0 auto;">
          <svg xmlns="http://www.w3.org/2000/svg" width="900" height="200" viewBox="0 0 900 200">
            <!-- Background -->
            <defs>
              <linearGradient id="blogs-bg" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
                <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
              </linearGradient>

              <filter id="shadow">
                <feGaussianBlur in="SourceAlpha" stdDeviation="3"/>
                <feOffset dx="0" dy="2" result="offsetblur"/>
                <feComponentTransfer>
                  <feFuncA type="linear" slope="0.3"/>
                </feComponentTransfer>
                <feMerge>
                  <feMergeNode/>
                  <feMergeNode in="SourceGraphic"/>
                </feMerge>
              </filter>
            </defs>

            <rect width="900" height="200" fill="url(#blogs-bg)"/>

            <!-- Header -->
            <text x="450" y="60"
                  font-family="-apple-system, sans-serif"
                  font-size="36"
                  font-weight="bold"
                  fill="#ffffff"
                  text-anchor="middle"
                  filter="url(#shadow)">
              📝 Blog Platform
            </text>

            <text x="450" y="95"
                  font-family="-apple-system, sans-serif"
                  font-size="16"
                  fill="rgba(255,255,255,0.8)"
                  text-anchor="middle">
              Distributed Blog Publishing • Powered by Caniblog
            </text>

            <!-- Write Button -->
            <g id="write-button"
               class="clickable"
               transform="translate(320, 130)"
               style="cursor: pointer;">
              <rect width="120" height="40" rx="20" fill="#10b981"/>
              <text x="60" y="26"
                    font-family="-apple-system, sans-serif"
                    font-size="15"
                    font-weight="600"
                    fill="#ffffff"
                    text-anchor="middle"
                    pointer-events="none">
                Write Post
              </text>
            </g>

            <!-- View Blog Button -->
            <g id="view-button"
               class="clickable"
               transform="translate(460, 130)"
               style="cursor: pointer;">
              <rect width="120" height="40" rx="20" fill="#8b5cf6"/>
              <text x="60" y="26"
                    font-family="-apple-system, sans-serif"
                    font-size="15"
                    font-weight="600"
                    fill="#ffffff"
                    text-anchor="middle"
                    pointer-events="none">
                View Blog
              </text>
            </g>
          </svg>

          <!-- Editor Container (hidden initially) -->
          <div id="blog-editor" style="display: none; background: white; padding: 30px; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.1); margin-top: 20px;">
            <h2 style="margin-top: 0;">Write a Blog Post</h2>

            <div style="margin-bottom: 20px;">
              <label style="display: block; font-weight: bold; margin-bottom: 5px;">Title</label>
              <input type="text" id="post-title" placeholder="Post title..."
                     style="width: 100%; padding: 12px; font-size: 16px; border: 2px solid #e0e0e0; border-radius: 6px;">
            </div>

            <div style="margin-bottom: 20px;">
              <label style="display: block; font-weight: bold; margin-bottom: 5px;">Author</label>
              <input type="text" id="post-author" placeholder="Your name"
                     style="width: 100%; padding: 12px; font-size: 16px; border: 2px solid #e0e0e0; border-radius: 6px;">
            </div>

            <div style="margin-bottom: 20px;">
              <label style="display: block; font-weight: bold; margin-bottom: 5px;">Content</label>
              <div style="margin-bottom: 10px;">
                <button id="format-markdown" style="padding: 8px 16px; margin-right: 10px; border: 2px solid #667eea; background: #667eea; color: white; border-radius: 6px; cursor: pointer; font-weight: bold;">Markdown</button>
                <button id="format-html" style="padding: 8px 16px; border: 2px solid #e0e0e0; background: white; color: #666; border-radius: 6px; cursor: pointer;">HTML</button>
              </div>
              <textarea id="post-content" placeholder="Write your post content here...

Markdown tips:
# Heading 1
## Heading 2
**bold** *italic*
[link](url)
![image](url)"
                        style="width: 100%; min-height: 300px; padding: 12px; font-size: 15px; font-family: monospace; border: 2px solid #e0e0e0; border-radius: 6px; resize: vertical;"></textarea>
            </div>

            <div style="margin-bottom: 20px;">
              <label style="display: block; font-weight: bold; margin-bottom: 5px;">Tags (comma-separated)</label>
              <input type="text" id="post-tags" placeholder="technology, web, federation"
                     style="width: 100%; padding: 12px; font-size: 16px; border: 2px solid #e0e0e0; border-radius: 6px;">
            </div>

            <div style="margin-bottom: 20px;">
              <label style="display: block; font-weight: bold; margin-bottom: 5px;">Summary (optional)</label>
              <textarea id="post-summary" placeholder="Brief summary for sharing..."
                        style="width: 100%; min-height: 60px; padding: 12px; font-size: 15px; border: 2px solid #e0e0e0; border-radius: 6px; resize: vertical;"></textarea>
            </div>

            <div style="display: flex; gap: 10px;">
              <button id="publish-button"
                      style="flex: 1; padding: 14px; background: #10b981; color: white; border: none; border-radius: 6px; font-size: 16px; font-weight: bold; cursor: pointer;">
                Publish Post
              </button>
              <button id="cancel-button"
                      style="padding: 14px 24px; background: #e0e0e0; color: #666; border: none; border-radius: 6px; font-size: 16px; font-weight: bold; cursor: pointer;">
                Cancel
              </button>
            </div>
          </div>

          <!-- Status message area -->
          <div id="blogs-status" style="margin-top: 20px; text-align: center;"></div>
        </div>
      `;

      // Add event listeners
      setupEventListeners(div);
    },

    bind: function($item, item) {
      // Nothing to bind
    }
  };

  function setupEventListeners(container) {
    const writeButton = container.querySelector('#write-button');
    const viewButton = container.querySelector('#view-button');
    const editor = container.querySelector('#blog-editor');
    const publishButton = container.querySelector('#publish-button');
    const cancelButton = container.querySelector('#cancel-button');
    const formatMarkdown = container.querySelector('#format-markdown');
    const formatHtml = container.querySelector('#format-html');
    const statusDiv = container.querySelector('#blogs-status');

    let currentFormat = 'markdown';

    // Write button - show editor
    if (writeButton) {
      writeButton.addEventListener('click', function() {
        editor.style.display = 'block';
        statusDiv.innerHTML = '';
        editor.scrollIntoView({ behavior: 'smooth' });
      });

      // Hover effect
      writeButton.addEventListener('mouseenter', function() {
        this.querySelector('rect').setAttribute('fill', '#059669');
      });
      writeButton.addEventListener('mouseleave', function() {
        this.querySelector('rect').setAttribute('fill', '#10b981');
      });
    }

    // View button - show blog
    if (viewButton) {
      viewButton.addEventListener('click', function() {
        showBlog(statusDiv);
      });

      // Hover effect
      viewButton.addEventListener('mouseenter', function() {
        this.querySelector('rect').setAttribute('fill', '#7c3aed');
      });
      viewButton.addEventListener('mouseleave', function() {
        this.querySelector('rect').setAttribute('fill', '#8b5cf6');
      });
    }

    // Format toggle
    if (formatMarkdown && formatHtml) {
      formatMarkdown.addEventListener('click', function() {
        currentFormat = 'markdown';
        formatMarkdown.style.background = '#667eea';
        formatMarkdown.style.color = 'white';
        formatMarkdown.style.fontWeight = 'bold';
        formatHtml.style.background = 'white';
        formatHtml.style.color = '#666';
        formatHtml.style.fontWeight = 'normal';
      });

      formatHtml.addEventListener('click', function() {
        currentFormat = 'html';
        formatHtml.style.background = '#667eea';
        formatHtml.style.color = 'white';
        formatHtml.style.fontWeight = 'bold';
        formatMarkdown.style.background = 'white';
        formatMarkdown.style.color = '#666';
        formatMarkdown.style.fontWeight = 'normal';
      });
    }

    // Publish button
    if (publishButton) {
      publishButton.addEventListener('click', async function() {
        const title = container.querySelector('#post-title').value.trim();
        const author = container.querySelector('#post-author').value.trim();
        const content = container.querySelector('#post-content').value.trim();
        const tags = container.querySelector('#post-tags').value.trim();
        const summary = container.querySelector('#post-summary').value.trim();

        if (!title || !content) {
          statusDiv.innerHTML = `
            <div style="background: #f8d7da; padding: 15px; border-radius: 8px; color: #721c24;">
              ❌ Title and content are required
            </div>
          `;
          return;
        }

        await publishPost({
          title,
          author: author || 'Anonymous',
          content,
          format: currentFormat,
          tags,
          summary
        }, statusDiv, editor);
      });
    }

    // Cancel button
    if (cancelButton) {
      cancelButton.addEventListener('click', function() {
        editor.style.display = 'none';
        // Clear form
        container.querySelector('#post-title').value = '';
        container.querySelector('#post-author').value = '';
        container.querySelector('#post-content').value = '';
        container.querySelector('#post-tags').value = '';
        container.querySelector('#post-summary').value = '';
      });
    }
  }

  async function publishPost(postData, statusDiv, editor) {
    statusDiv.innerHTML = `
      <div style="background: #fef3cd; padding: 15px; border-radius: 8px; color: #856404;">
        ⏳ Publishing "${postData.title}"...
      </div>
    `;

    try {
      const response = await fetch('/plugin/blogs/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(postData)
      });

      const result = await response.json();

      if (result.success) {
        editor.style.display = 'none';

        statusDiv.innerHTML = `
          <div style="background: #d4edda; padding: 20px; border-radius: 8px; color: #155724;">
            <h3 style="margin: 0 0 10px 0;">✅ Post Published!</h3>
            <p style="margin: 5px 0;"><strong>Title:</strong> ${result.post.title}</p>
            <p style="margin: 5px 0;"><strong>Author:</strong> ${result.post.author}</p>
            <p style="margin: 5px 0;"><strong>Reading Time:</strong> ${result.post.readingTime}</p>
            <p style="margin: 5px 0;"><strong>Word Count:</strong> ${result.post.wordCount}</p>
            ${result.post.tags.length > 0 ? `<p style="margin: 5px 0;"><strong>Tags:</strong> ${result.post.tags.join(', ')}</p>` : ''}
            <button onclick="location.reload()" style="
              margin-top: 15px;
              padding: 10px 20px;
              background: #10b981;
              color: white;
              border: none;
              border-radius: 6px;
              cursor: pointer;
              font-size: 14px;
              font-weight: 600;
            ">
              Write Another Post
            </button>
          </div>
        `;
      } else {
        throw new Error(result.error || 'Publish failed');
      }
    } catch (err) {
      statusDiv.innerHTML = `
        <div style="background: #f8d7da; padding: 15px; border-radius: 8px; color: #721c24;">
          ❌ Publish failed: ${err.message}
        </div>
      `;
    }
  }

  async function showBlog(statusDiv) {
    statusDiv.innerHTML = `
      <div style="background: #d1ecf1; padding: 15px; border-radius: 8px; color: #0c5460;">
        ⏳ Loading blog...
      </div>
    `;

    try {
      const response = await fetch('/plugin/blogs/feed');
      const result = await response.json();

      if (result.success) {
        if (result.posts.length === 0) {
          statusDiv.innerHTML = `
            <div style="background: #e2e3e5; padding: 20px; border-radius: 8px; color: #383d41;">
              <p style="margin: 0;">📝 No posts yet</p>
              <p style="margin: 10px 0 0 0; font-size: 14px;">Write your first blog post to get started!</p>
            </div>
          `;
        } else {
          let postsHtml = result.posts.map(post => `
            <div style="background: white; padding: 20px; margin-bottom: 15px; border-radius: 8px; border-left: 4px solid #8b5cf6;">
              <div style="font-weight: bold; font-size: 20px; margin-bottom: 8px;">${post.title || 'Untitled'}</div>
              ${post.authors ? `<div style="color: #666; margin-bottom: 8px;">by ${post.authors[0]?.name || 'Unknown'}</div>` : ''}
              <div style="color: #555; margin-bottom: 10px;">${post.summary || 'No summary available'}</div>
              <div style="font-size: 12px; color: #999;">
                ${post['reading-time'] || 'Unknown'} read
                ${post['published-date'] ? ' • ' + new Date(post['published-date']).toLocaleDateString() : ''}
                ${post.tags && post.tags.length > 0 ? ' • ' + post.tags.join(', ') : ''}
              </div>
            </div>
          `).join('');

          statusDiv.innerHTML = `
            <div style="background: #d4edda; padding: 20px; border-radius: 8px; color: #155724; text-align: left;">
              <h3 style="margin: 0 0 15px 0; text-align: center;">📝 Blog (${result.posts.length} posts)</h3>
              ${postsHtml}
            </div>
          `;
        }
      } else {
        throw new Error(result.error || 'Failed to load blog');
      }
    } catch (err) {
      statusDiv.innerHTML = `
        <div style="background: #f8d7da; padding: 15px; border-radius: 8px; color: #721c24;">
          ❌ Error: ${err.message}
        </div>
      `;
    }
  }

})();
