import os
from dotenv import load_dotenv

_root = os.path.join(os.path.dirname(__file__), "..")
load_dotenv(os.path.join(_root, ".env.local"), override=True)
load_dotenv(os.path.join(_root, ".env"))

ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")
LEONARDO_API_KEY = os.getenv("LEONARDO_API_KEY", "")
STORAGE_DIR = os.path.join(os.path.dirname(__file__), "storage")
CLAUDE_MODEL = "claude-sonnet-4-20250514"
LEONARDO_MODEL_ID = "de7d3faf-762f-48e0-b3b7-9d0ac3a3fcf3"  # Leonardo Phoenix 1.0
MAX_ILLUSTRATIONS = 5
DEFAULT_ILLUSTRATIONS = 3
DEFAULT_STYLE = "anime style illustration"
