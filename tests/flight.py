"""Time a moving camera during a seven-bot solo fight against a local build."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.getenv("CHROME", "/usr/bin/chromium"),
        args=["--no-sandbox"],
    )
    for mobile in [False, True]:
        page = browser.new_page(
            viewport={"width": 844, "height": 390} if mobile else {"width": 1366, "height": 768},
            has_touch=mobile, is_mobile=mobile, service_workers="block",
        )
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(os.getenv("URL", "http://127.0.0.1:8787/"))
        page.select_option("#soloarena", index=int(os.getenv("ARENA", "0")))
        page.select_option("#solobots", index=7)
        page.click("#solo")
        page.wait_for_timeout(500)
        if mobile:
            session = page.context.new_cdp_session(page)
            for kind, points in [("touchStart", [(70,325),(770,326)]),
                                 ("touchMove", [(108,296),(808,332)])]:
                session.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [
                    {"x": x, "y": y, "id": i} for i,(x,y) in enumerate(points)]})
        else:
            page.mouse.move(920, 410)
            page.keyboard.down("d")
            page.keyboard.down("w")
            page.mouse.down()
        result = page.evaluate("""async () => {
            const samples = []
            let last = performance.now()
            for (let i=0; i<120; i++){
                await new Promise(requestAnimationFrame)
                const now = performance.now()
                samples.push(now-last)
                last=now
            }
            samples.sort((a,b)=>a-b)
            return [samples[60], samples[114]]
        }""")
        print("Mobile" if mobile else "Desktop", "median/p95 ms", result, flush=True)
        assert not errors, errors
        page.close()
