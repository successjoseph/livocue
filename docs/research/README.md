# Research: following a live speaker

**Owner:** Melvina (researcher, product designer)
**Status:** v1.3, 7 December 2026
**Full report:** [livocue-research-report-v1.3.pdf](livocue-research-report-v1.3.pdf)
**Basis:** PRD v1.2 / FRD v1.1, 8 build days (1–8 December 2026), submission 9 December. Scope: Modules 4, 5, 6, 8 and 10.

## The question

Presenters already own the material they speak from. The problem is not making slides — it is getting the
right one on screen while talking, without breaking eye contact to hunt for it. We asked three things:

1. Does anyone already solve live speech-to-slide following, and how well?
2. What does the literature say about matching speech to slide content cheaply and reliably?
3. Where is the gap that justifies building this rather than recommending an existing tool?

## Method

Ten academic papers (2021–2026, plus a 2016 baseline) and six commercial or open-source tools. Each paper was
mapped to a module, its limitation recorded, and the gap translated into the FR that answers it. Sources are
listed at the bottom; the caveats are in **Limitations** and should be read before quoting this work.

## What the literature says

| Area | Finding | What we do about it |
|---|---|---|
| Document-to-slide (PPTAgent, PresentAgent) | Modern generators produce better layout and planning, but stop at a static file. Neither follows a speaker nor checks what it invents. | Slides are prepared ahead, then used as the matching target. Payloads are validated before render (FR-023–FR-025). |
| Live matching (TalkDirector, Say It All, Attend to What I Say, Asadi et al.) | Lightweight sentence embeddings beat LLM calls on F1 and latency; LLMs misread polite lines ("thank you for your attention") as the end of a talk. Multi-slide deck control is largely unexplored. | On-device embedding match first, AI only when two slides are close (FR-054, FR-060). Conservative switching with a cooldown (FR-066). |
| Speech recognition of domain terms (Contextual Earnings-22, Hou et al.) | Custom vocabulary helps, but accuracy degrades past roughly 1,000 bias words. | We send 66 book names plus deck terms, deliberately under the ceiling (FR-052). |
| Anti-hallucination (attribution survey, Zhao et al.) | Grounding and filtering reduce invented claims but never reach zero. | Scripture is read from an offline dataset and never generated (FR-038); every slide carries a source reference checked at render (FR-018, FR-025). |
| Summaries (Golia & Kalita) | Recursive topic summarisation with action-item extraction beats generic summaries by roughly 5% BERTScore. | Adapted for single-speaker talks after the MVP; not in the submission build. |

## Prior art

| Tool | What it does | What it misses for us |
|---|---|---|
| Pewbeam | Closest comparison. Desktop app, detects explicit and implied references in live speech, pulls verses offline, sermon notes to slides, manual override, post-session notes. | Church worship workflow: lyrics, Greek/Hebrew lexicons, NDI feeds. Built for one setting, one document, one speaker type. |
| Rhema (open source) | Reference parsing plus text matching against stored verses. | Projection only. No deck, no general documents. |
| TajiCast | Automated scripture display. | Projection only. |
| VerseFlow | Voice-triggered scripture presentation. | Projection only, single verse at a time. |
| RhemaCast | Real-time church scripture projection. | Projection only. |
| PrayerKey | Live church media and verse display. | Projection only. |

None of the six publishes accuracy or latency benchmarks — we could not find any, which is itself worth saying.

## The gap we address

Existing work solves pieces in isolation: static deck generation offline, matching speech within a single slide,
or church-specific verse projection. Nothing we found builds a multi-document, source-checked deck for any
speaking setting, follows the speaker across main slides, quotations and scripture, returns to the main slide
automatically, and leaves the presenter in control. Bringing those together — with a scripture-and-sermon test
set of our own — is the contribution.

## How it changed the build

1. **Local embeddings by default, AI as fallback.** Evidence for this was strong enough to make it the
   architecture, not an optimisation (ADR 0005, ADR 0006).
2. **Closing detection dropped from the MVP.** Both the LLM misreads transitions and a live demo cannot afford
   one wrong cut to the closing slide. It is parked in the backlog.

## Limitations

- Notes for papers 1–4 and 6–10 come from abstracts and quoted sections, not the full text; paper 5 was read
  in full.
- Several sources are arXiv preprints rather than peer-reviewed publications.
- This version includes no primary user interviews. Problem validation rests on the literature review, the
  prior-art review of six tools and their public product documentation. No claim about user behaviour is made
  beyond those sources. Interviews remain the first task after submission and will be appended as v2.0.
- Pewbeam is described from its public product page only. Company details beyond the product — founding,
  team, funding — are out of scope here and should not be quoted without a second source.

## References

1. Zheng, H., Guan, X., Kong, H., Zhang, W., Zheng, J., Zhou, W., Lin, H., Lu, Y., He, B., Han, X., & Sun, L. (2025). *PPTAgent: Generating and evaluating presentations beyond text-to-slides.* EMNLP 2025 (ACL). https://arxiv.org/abs/2501.03936
2. Shi, J., Zhang, Z., Wu, B., Liang, Y., Fang, M., Chen, L., & Zhao, Y. (2025). *PresentAgent: Multimodal agent for presentation video generation.* arXiv preprint. https://arxiv.org/pdf/2507.04036
3. Lee, G., Ding, Y., Phadnis, V., Manocha, D., & Du, R. (2025). *TalkDirector: Real-time multimodal slide augmentation for adaptive presenter integration.* ACM UIST 2025. https://www.cs.umd.edu/content/talkdirector-real-time-multimodal-slide-augmentation-adaptive-presenter-integration
4. Peng, Y.-H., Jang, J., Bigham, J. P., & Pavel, A. (2021). *Say It All: Feedback for improving non-visual presentation accessibility.* ACM CHI 2021. https://dl.acm.org/doi/fullHtml/10.1145/3411764.3445572 (preprint: https://arxiv.org/pdf/2103.14491)
5. Mariam, M. K. M., & Jawahar, C. V. (2026). *Attend to what I say.* arXiv preprint. https://arxiv.org/abs/2601.10244
6. Asadi, R., Fell, H., Bickmore, T., & Trinh, H. (2016). *Semantic keyword spotting for live presentation tracking.* Interspeech 2016 (ISCA). https://www.isca-archive.org/interspeech_2016/asadi16_interspeech.html
7. Durmus, B., Cen, C., Pacheco, E., Okan, A., & Orhon, A. (2026). *Contextual Earnings-22: A speech recognition benchmark with custom vocabulary in the wild.* arXiv preprint. https://arxiv.org/pdf/2604.07354
8. Hou, H., Gong, X., Zhang, W., Wang, W., & Qian, Y. (2025). *Ranking and selection of bias words for contextual bias speech recognition.* Interspeech 2025 (ISCA), 5183–5187. https://www.isca-archive.org/interspeech_2025/hou25_interspeech.pdf
9. Zhao, Y., Liu, Z., Zheng, Y., & Lam, K.-Y. (2026). *Attribution techniques for mitigating hallucinated information in RAG systems: A survey.* ICAIIC 2026 / arXiv.
10. Golia, L., & Kalita, J. (2023). *Action-item-driven summarization of long meeting transcripts.* arXiv preprint. https://arxiv.org/html/2312.17581v1
