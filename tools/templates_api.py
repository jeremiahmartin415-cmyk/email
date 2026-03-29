"""
Template & Image Upload Tool
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
Upload HTML templates to Klaviyo, convert plain text drafts to HTML,
and manage template images.

Usage:
    python tools/templates_api.py upload --name "My Template" --html path/to/template.html
    python tools/templates_api.py convert --input path/to/draft.txt --output path/to/output.html
    python tools/templates_api.py list
"""

import argparse
import json
import re
import os

from klaviyo_client import KlaviyoClient


def get_client() -> KlaviyoClient:
    return KlaviyoClient()


# ── Plain Text to HTML Conversion ──────────────────────

def plain_text_to_html(markdown_text: str) -> str:
    """Convert a plain text email draft (with markdown formatting) to simple HTML."""
    html = markdown_text

    # Bold: **text** → <strong>text</strong>
    html = re.sub(r"\*\*(.*?)\*\*", r"<strong>\1</strong>", html)

    # Italic: *text* → <em>text</em>
    html = re.sub(r"\*(.*?)\*", r"<em>\1</em>", html)

    # CTA: >> text << followed by URL → styled link
    html = re.sub(
        r">> (.*?) <<\n(https?://\S+)",
        r'<p style="text-align:center;margin:24px 0">'
        r'<a href="\2" style="color:#2563EB;font-weight:bold;font-size:16px;'
        r'text-decoration:none">\1</a></p>',
        html,
    )

    # Convert line breaks to <br> but preserve paragraph spacing
    paragraphs = html.split("\n\n")
    html_paragraphs = []
    for p in paragraphs:
        p = p.strip()
        if p:
            # Don't wrap already-tagged content
            if p.startswith("<p") or p.startswith("<a"):
                html_paragraphs.append(p)
            else:
                lines = p.replace("\n", "<br>\n")
                html_paragraphs.append(f"<p>{lines}</p>")

    body_html = "\n".join(html_paragraphs)

    # Wrap in a simple email container
    full_html = f"""<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {{ margin: 0; padding: 0; background-color: #f5f5f5; }}
    .container {{ max-width: 600px; margin: 0 auto; padding: 32px 24px; background-color: #ffffff; font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 15px; line-height: 1.6; color: #1a1a1a; }}
    p {{ margin: 0 0 16px 0; }}
    strong {{ font-weight: 700; }}
  </style>
</head>
<body>
  <div class="container">
    {body_html}
  </div>
</body>
</html>"""

    return full_html


def extract_plain_text(markdown_text: str) -> str:
    """Strip markdown formatting to produce a clean plain text version."""
    text = markdown_text
    text = re.sub(r"\*\*(.*?)\*\*", r"\1", text)
    text = re.sub(r"\*(.*?)\*", r"\1", text)
    text = re.sub(r">> (.*?) <<", r"\1", text)
    return text


# ── Klaviyo Template API ───────────────────────────────

def upload_template(name: str, html_content: str) -> dict:
    """Upload an HTML template to Klaviyo."""
    client = get_client()

    payload = {
        "data": {
            "type": "template",
            "attributes": {
                "name": name,
                "html": html_content,
                "text": "",  # Klaviyo auto-generates plain text
            },
        }
    }

    result = client.post("templates", payload)
    template_id = result["data"]["id"]
    print(f"Template uploaded: {template_id}")
    return result


def update_template(template_id: str, html_content: str) -> dict:
    """Update an existing template's HTML."""
    client = get_client()

    payload = {
        "data": {
            "type": "template",
            "id": template_id,
            "attributes": {"html": html_content},
        }
    }

    result = client.patch(f"templates/{template_id}", payload)
    print(f"Template updated: {template_id}")
    return result


def list_templates(limit: int = 20) -> list[dict]:
    """List existing templates."""
    client = get_client()

    result = client.get("templates", params={"page[size]": limit})
    templates = result.get("data", [])

    for t in templates:
        attrs = t["attributes"]
        print(f"  {t['id']} | {attrs.get('name', 'N/A')}")

    return templates


def get_template(template_id: str) -> dict:
    """Get a specific template by ID."""
    client = get_client()
    return client.get(f"templates/{template_id}")


# ── Image Upload ───────────────────────────────────────

def upload_image(image_path: str, name: str | None = None) -> dict:
    """Upload an image to Klaviyo's CDN."""
    client = get_client()
    import base64

    with open(image_path, "rb") as f:
        image_data = base64.b64encode(f.read()).decode()

    filename = name or os.path.basename(image_path)

    payload = {
        "data": {
            "type": "image",
            "attributes": {
                "name": filename,
                "import_from_url": None,
                "data": f"data:image/png;base64,{image_data}",
            },
        }
    }

    result = client.post("images", payload)
    image_url = result["data"]["attributes"]["image_url"]
    print(f"Image uploaded: {image_url}")
    return result


# ── CLI ────────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser(description="Klaviyo Template Manager")
    sub = parser.add_subparsers(dest="action", required=True)

    # upload
    p_upload = sub.add_parser("upload")
    p_upload.add_argument("--name", required=True)
    p_upload.add_argument("--html", required=True, help="Path to HTML file")

    # convert
    p_convert = sub.add_parser("convert")
    p_convert.add_argument("--input", required=True, help="Path to plain text draft")
    p_convert.add_argument("--output", required=True, help="Path for HTML output")

    # list
    sub.add_parser("list")

    args = parser.parse_args()

    if args.action == "upload":
        with open(args.html) as f:
            html = f.read()
        result = upload_template(args.name, html)
        print(json.dumps(result, indent=2))

    elif args.action == "convert":
        with open(args.input) as f:
            markdown = f.read()
        html = plain_text_to_html(markdown)
        with open(args.output, "w") as f:
            f.write(html)
        print(f"Converted: {args.input} → {args.output}")

    elif args.action == "list":
        list_templates()


if __name__ == "__main__":
    main()
