"""
Website Screenshot Tool
~~~~~~~~~~~~~~~~~~~~~~~
Takes screenshots of websites for design system extraction.
Used during the design profile creation phase to capture
the brand's actual visual design.

Usage:
    python tools/screenshot.py --url https://yourbrand.com --output screenshots/homepage.png
    python tools/screenshot.py --url https://yourbrand.com/products --output screenshots/products.png --full-page

Requires: playwright (pip install playwright && playwright install chromium)
"""

import argparse
import asyncio
import os


async def take_screenshot(
    url: str,
    output_path: str,
    full_page: bool = False,
    width: int = 1440,
    height: int = 900,
) -> str:
    """Take a screenshot of a website."""
    try:
        from playwright.async_api import async_playwright
    except ImportError:
        print("Error: playwright is required.")
        print("Install it: pip install playwright && playwright install chromium")
        return ""

    os.makedirs(os.path.dirname(output_path) or ".", exist_ok=True)

    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={"width": width, "height": height})

        await page.goto(url, wait_until="networkidle")
        await page.screenshot(path=output_path, full_page=full_page)
        await browser.close()

    print(f"Screenshot saved: {output_path}")
    return output_path


async def extract_styles(url: str) -> dict:
    """Extract computed CSS styles from key elements on a page."""
    try:
        from playwright.async_api import async_playwright
    except ImportError:
        print("Error: playwright is required.")
        return {}

    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page()
        await page.goto(url, wait_until="networkidle")

        # Extract styles from common elements
        styles = await page.evaluate("""() => {
            const getStyles = (selector) => {
                const el = document.querySelector(selector);
                if (!el) return null;
                const computed = window.getComputedStyle(el);
                return {
                    fontFamily: computed.fontFamily,
                    fontSize: computed.fontSize,
                    fontWeight: computed.fontWeight,
                    lineHeight: computed.lineHeight,
                    color: computed.color,
                    backgroundColor: computed.backgroundColor,
                    padding: computed.padding,
                    margin: computed.margin,
                    borderRadius: computed.borderRadius,
                };
            };

            return {
                h1: getStyles('h1'),
                h2: getStyles('h2'),
                h3: getStyles('h3'),
                body: getStyles('body'),
                p: getStyles('p'),
                button: getStyles('button') || getStyles('a.btn') || getStyles('[class*="button"]'),
                nav: getStyles('nav'),
                footer: getStyles('footer'),
            };
        }""")

        await browser.close()

    return styles


# ── CLI ────────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser(description="Website Screenshot Tool")
    parser.add_argument("--url", required=True, help="URL to screenshot")
    parser.add_argument("--output", required=True, help="Output file path")
    parser.add_argument("--full-page", action="store_true", help="Capture full page")
    parser.add_argument("--width", type=int, default=1440)
    parser.add_argument("--height", type=int, default=900)
    parser.add_argument("--extract-styles", action="store_true", help="Extract CSS styles")

    args = parser.parse_args()

    if args.extract_styles:
        import json
        styles = asyncio.run(extract_styles(args.url))
        print(json.dumps(styles, indent=2))
    else:
        asyncio.run(
            take_screenshot(
                args.url, args.output, args.full_page, args.width, args.height
            )
        )


if __name__ == "__main__":
    main()
