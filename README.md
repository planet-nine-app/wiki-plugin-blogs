# wiki-plugin-blogs

> **📝 Distributed Blog Platform for The Advancement**
>
> Write and publish blog posts using Caniblog feeds with Sanora storage

A Federated Wiki plugin for distributed blogging using the [Caniblog feed spec](../../allyabase/specs/caniblog.md).

## Features

- **Privacy-First** - No tracking, community-owned content
- **Caniblog Support** - Standard JSON-based blog feed format
- **Distributed Storage** - Uses Sanora (allyabase service) for post storage
- **Multiple Formats** - Write in Markdown or HTML
- **SVG-Based UI** - PLACE-agnostic interface (works in wiki, Roam, anywhere)
- **Rich Editor** - Built-in editor with format toggle
- **Automatic Processing** - Converts between Markdown/HTML, calculates reading time
- **Federation Ready** - Posts can be shared across federated wikis

## Quick Start

### Prerequisites

1. **Allyabase running**: Blogs plugin requires Sanora service
   ```bash
   # Launch allyabase via the plugin
   curl -X POST http://localhost:3000/plugin/allyabase/launch

   # Wait for services to start (~60 seconds)
   # Check status
   curl http://localhost:3000/plugin/allyabase/healthcheck
   ```

### Installation

```bash
# Via plugmatic (recommended)
# Add "blogs" to a plugmatic item in your wiki

# Or via npm
cd /path/to/wiki/node_modules
git clone https://github.com/planet-nine-app/wiki-plugin-blogs.git
cd wiki-plugin-blogs
npm install
```

### Usage

1. **Add blogs item to a wiki page**:
   ```json
   {
     "type": "blogs",
     "id": "unique-id",
     "text": "My Blog"
   }
   ```

2. **Write a post**:
   - Click "Write Post"
   - Enter title, author, and content
   - Choose Markdown or HTML format
   - Add tags (optional)
   - Click "Publish Post"

3. **View blog**:
   - Click "View Blog" to see all published posts
   - Posts appear in Caniblog feed at `/feeds/posts/:uuid`

## Writing Posts

### Markdown Format (Default)

```markdown
# Heading 1
## Heading 2

**bold text** *italic text*

[Link text](https://example.com)

![Image](https://example.com/image.jpg)

- List item 1
- List item 2

> Blockquote
```

### HTML Format

```html
<h1>Heading 1</h1>
<h2>Heading 2</h2>

<p><strong>bold</strong> <em>italic</em></p>

<a href="https://example.com">Link</a>

<img src="https://example.com/image.jpg" alt="Image">

<ul>
  <li>List item 1</li>
  <li>List item 2</li>
</ul>

<blockquote>Blockquote</blockquote>
```

## Caniblog Feed Format

Blogs uses the Caniblog feed specification:

- **Standard**: JSON-based feeds (not XML/RSS)
- **Content**: HTML, Markdown, and plain text versions
- **Metadata**: Reading time, word count, tags, categories
- **Access Models**: Free, subscription, paid posts
- **Federation**: Cross-blog references and syndication

See [Caniblog Specification](../../allyabase/specs/caniblog.md) for details.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /plugin/blogs/publish | Publish blog post |
| GET | /plugin/blogs/feed | Get blog feed (all posts) |
| POST | /plugin/blogs/upload-image | Upload image |
| ALL | /plugin/blogs/sanora/* | Proxy to Sanora |

### Publish API

```bash
curl -X POST http://localhost:3000/plugin/blogs/publish \
  -H "Content-Type: application/json" \
  -d '{
    "title": "My First Post",
    "author": "Jane Blogger",
    "content": "# Hello World\n\nThis is my first post!",
    "format": "markdown",
    "tags": "blogging, web",
    "summary": "My introduction to blogging"
  }'
```

Response:
```json
{
  "success": true,
  "post": {
    "id": "post_1234567890_abc123",
    "title": "My First Post",
    "slug": "my-first-post",
    "author": "Jane Blogger",
    "summary": "My introduction to blogging",
    "readingTime": "2 min",
    "wordCount": 487,
    "format": "markdown",
    "tags": ["blogging", "web"],
    "url": "http://localhost:7243/products/uuid/My%20First%20Post",
    "published": "2026-02-05T12:00:00.000Z"
  }
}
```

## Architecture

### Integration with Allyabase Services

```
wiki-plugin-blogs
├── Write post (Markdown or HTML)
│   ├── Convert formats (marked, turndown)
│   ├── Sanitize HTML (sanitize-html)
│   ├── Calculate reading time & word count
│   └── Upload to Sanora (7243)
│
├── Storage (Sanora - port 7243)
│   ├── Store post as product
│   ├── Store metadata (tags, categories, etc.)
│   └── Generate Caniblog feeds
│
└── Access via Caniblog Feed
    └── /feeds/posts/:uuid endpoint
```

### Content Processing

1. **Markdown → HTML**: Uses `marked` library
2. **HTML → Markdown**: Uses `turndown` library
3. **Sanitization**: Uses `sanitize-html` to prevent XSS
4. **Reading Time**: 200 words per minute calculation
5. **Slug Generation**: URL-friendly title conversion

## Part of The Advancement

Blogs is part of **The Advancement** - rebuilding platforms for communities:

**Replaces**: Substack, Medium, WordPress.com
**Cost**: Community-hosted (vs $10/month + 10% platform fees)
**Features**:
- Community blog hosting
- Author ownership (100% of content and audience)
- Multiple access models (free, subscription, paid)
- No platform fees
- Federation-ready (share across wikis)
- Privacy-first (no tracking)

See [THE-ADVANCEMENT.md](./THE-ADVANCEMENT.md) for the full vision.

## Development

### Project Structure

```
wiki-plugin-blogs/
├── client/
│   └── blogs.js           # SVG-based UI + editor
├── server/
│   └── server.js          # Sanora integration + content processing
├── package.json           # Dependencies
├── factory.json           # Plugin metadata
├── index.js               # Entry point
├── README.md              # This file
├── CLAUDE.md              # Developer documentation
└── THE-ADVANCEMENT.md     # Vision document
```

### Dependencies

- **multer**: File upload handling
- **marked**: Markdown to HTML conversion
- **turndown**: HTML to Markdown conversion
- **sanitize-html**: XSS prevention
- **http-proxy**: Proxy to Sanora
- **node-fetch**: HTTP requests
- **form-data**: Multipart form data
- **sessionless-node**: Cryptographic authentication

### Testing

```bash
# 1. Start wiki with allyabase
wiki --port 3000

# 2. Launch allyabase services
curl -X POST http://localhost:3000/plugin/allyabase/launch

# 3. Publish test post
curl -X POST http://localhost:3000/plugin/blogs/publish \
  -H "Content-Type: application/json" \
  -d '{"title":"Test","author":"Me","content":"# Test\n\nHello!","format":"markdown"}'

# 4. Check feed
curl http://localhost:3000/plugin/blogs/feed
```

## Roadmap

### Phase 1: MVP ✅
- ✅ Blog post publishing (Markdown & HTML)
- ✅ Content format conversion
- ✅ Sanora integration (storage)
- ✅ SVG-based UI with editor
- ✅ Caniblog feed support

### Phase 2: Enhanced Editor
- 🔲 WYSIWYG editor option
- 🔲 Image upload and embedding
- 🔲 Draft saving
- 🔲 Post scheduling
- 🔲 Revision history

### Phase 3: Blog Features
- 🔲 Categories and series
- 🔲 Featured images
- 🔲 Post search
- 🔲 Related posts
- 🔲 RSS feed compatibility

### Phase 4: Engagement
- 🔲 Comments system
- 🔲 Reactions (like, love, etc.)
- 🔲 View counts
- 🔲 Social sharing
- 🔲 Newsletter integration

### Phase 5: Federation
- 🔲 Cross-blog references
- 🔲 Federated discovery
- 🔲 Syndication tracking
- 🔲 WebMention support
- 🔲 Author emojicodes

## Access Models

Caniblog supports multiple monetization models (planned):

- **Free**: Public posts for everyone
- **Subscription**: Members-only content (like Substack)
- **Paid Posts**: One-time purchase to read
- **Donation**: Optional tips/support
- **Newsletter**: Email delivery

## License

MIT

## Credits

- **Caniblog Spec**: [planet-nine-app/allyabase/specs/caniblog.md](../../allyabase/specs/caniblog.md)
- **Sanora**: Post storage service (allyabase)
- **Built with 💚 for The Advancement**
