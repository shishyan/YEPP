"""7-Platform AI Prompt Generator (Claude, ChatGPT, Gemini, NotebookLM, Google Flow, Antigravity, Make.com)."""

from __future__ import annotations

from .schemas import PromptGenerateRequest, PromptGenerateResponse


def generate_prompt(req: PromptGenerateRequest) -> PromptGenerateResponse:
    p = req.platform
    g = req.goal
    topic = req.topic.strip()
    aspect = req.aspect_ratio

    if p == "google_flow":
        compiled = (
            f"gflow-headless image t2i --aspect {aspect} --model nano-pro --prompt "
            f"\"Cinematic ultra-detailed 2.5D visual frame for '{topic}', dramatic warm golden rim lighting, "
            f"clean unobstructed composition with zero text overlays, zero UI buttons, zero watermarks, {req.tone}.\""
        )
        notes = [
            "Uses `gflow-headless` with `--model nano-pro` for non-blocking background generation.",
            "Omits literal aspect ratio strings inside the prompt text to prevent badge text leaks.",
        ]
    elif p == "antigravity":
        compiled = (
            f"Build an autonomous multi-agent workflow for '{topic}' ({g}).\n"
            "Constraints:\n"
            "1. Enforce strict Zero-CTA purity (zero subscribe/like/bell requests).\n"
            "2. Run a 7-Dimension YEPP! pre-flight scorecard before exporting.\n"
            "3. Emit OpenReel v1.2.0 JSON + Colab L4 GPU cloud render script (no heavy local renders)."
        )
        notes = [
            "Designed for Google Antigravity + YEPP! MCP server (`http://127.0.0.1:8787/mcp`).",
            "Enforces cloud GPU rendering and YPP existential survival rules out of the box.",
        ]
    elif p == "notebooklm":
        compiled = (
            f"Analyze the uploaded sources on '{topic}' and extract a structured {g} source brief.\n"
            "Output:\n- 5 counter-intuitive insights backed by exact source facts\n"
            "- A 4-act narrative arc with transient visual callouts\n- Zero generic filler or engagement begging."
        )
        notes = ["Paste directly into NotebookLM Studio / Source Guide."]
    elif p == "make_com":
        compiled = (
            f"Make.com Scenario Blueprint ({g}):\n"
            f"1. Trigger: Schedule <= 2 runs/day (YPP anti-farm safe).\n"
            f"2. HTTP Module -> POST http://127.0.0.1:8787/api/videos {{topic: '{topic}', enforce_zero_cta: true}}.\n"
            "3. Gate: Verify preflight.zero_cta_passed == true & swap_test_uniqueness_score >= 75.\n"
            "4. Upload as Unlisted with containsSyntheticMedia=true."
        )
        notes = ["Includes automatic YPP pre-flight gate before scheduling any upload."]
    else:
        compiled = (
            f"[{p.upper()} SYSTEM PROMPT — {g.replace('_', ' ').upper()}]\n"
            f"Topic: {topic}\nTone: {req.tone}\nFormat: {aspect}\n\n"
            "Instructions:\n"
            "- Open with a high-tension hook in the first 6 seconds (no channel intros).\n"
            "- Structure into distinct visual scenes with varied camera motions to pass YouTube's Swap Test.\n"
            "- STRICT ZERO-CTA RULE: Do NOT ask viewers to subscribe, like, comment, or hit the bell.\n"
            "- Provide title + description free of #viral/#fyp spam hashtags."
        )
        notes = [
            f"Optimized for {p.title()} with YEPP! Zero-CTA and Swap-Test diversity constraints.",
            "Can be chained directly with the YEPP! MCP tool `create_faceless_video`.",
        ]

    return PromptGenerateResponse(
        platform=p,
        goal=g,
        compiled_prompt=compiled,
        usage_notes=notes,
    )
