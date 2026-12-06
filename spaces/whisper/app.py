"""LivoCue cloud speech engine: a Gradio app for a Hugging Face ZeroGPU Space.

Takes a short audio clip (about 1 to 12 seconds) and returns the text.
A vocabulary prompt (names, book titles, deck words) can be passed to bias recognition.

Space variables (optional):
  MODEL_ID  default "openai/whisper-large-v3-turbo"
"""
import os

import gradio as gr
import spaces
import torch
from transformers import pipeline

MODEL_ID = os.environ.get("MODEL_ID", "openai/whisper-large-v3-turbo")

# ZeroGPU lets the model be placed on "cuda" at start-up; the GPU is attached only while a decorated call runs.
asr = pipeline(
    "automatic-speech-recognition",
    model=MODEL_ID,
    torch_dtype=torch.float16,
    device="cuda",
)


@spaces.GPU(duration=30)
def transcribe(audio_path, prompt=""):
    if not audio_path:
        return ""
    generate_kwargs = {"language": "en", "task": "transcribe"}
    prompt = (prompt or "").strip()
    if prompt:
        generate_kwargs["prompt_ids"] = asr.tokenizer.get_prompt_ids(prompt, return_tensors="pt").to("cuda")
    result = asr(audio_path, generate_kwargs=generate_kwargs)
    text = result["text"].strip()
    # Whisper sometimes echoes the prompt when the clip is silent or very short.
    if prompt and text.startswith(prompt[:40]):
        text = text[len(prompt):].strip()
    return text


demo = gr.Interface(
    fn=transcribe,
    inputs=[gr.Audio(type="filepath", label="Audio"), gr.Textbox(label="Vocabulary prompt")],
    outputs=gr.Textbox(label="Text"),
    api_name="transcribe",
    title="LivoCue speech engine",
    flagging_mode="never",
)

if __name__ == "__main__":
    demo.launch()
