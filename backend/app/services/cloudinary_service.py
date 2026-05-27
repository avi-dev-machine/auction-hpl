"""Cloudinary upload helpers for player avatars, payment screenshots, team logos."""
import cloudinary
import cloudinary.uploader
from app.core.config import settings

cloudinary.config(
    cloud_name=settings.CLOUDINARY_CLOUD_NAME,
    api_key=settings.CLOUDINARY_API_KEY,
    api_secret=settings.CLOUDINARY_API_SECRET,
    secure=True,
)


def upload_payment_screenshot(file_bytes: bytes, filename: str) -> str:
    """Upload payment screenshot and return secure URL."""
    result = cloudinary.uploader.upload(
        file_bytes,
        folder="player-payments",
        public_id=filename,
        overwrite=True,
        resource_type="image",
        transformation=[
            {"width": 800, "height": 800, "crop": "limit"},
            {"quality": "auto"},
            {"fetch_format": "auto"},
        ],
    )
    return result["secure_url"]


def upload_team_logo(file_bytes: bytes, team_name: str) -> str:
    """Upload team logo and return secure URL."""
    result = cloudinary.uploader.upload(
        file_bytes,
        folder="team-logos",
        public_id=team_name.lower().replace(" ", "_"),
        overwrite=True,
        resource_type="image",
        transformation=[
            {"width": 400, "height": 400, "crop": "fill"},
            {"quality": "auto"},
            {"fetch_format": "auto"},
        ],
    )
    return result["secure_url"]


def upload_player_avatar(file_bytes: bytes, player_id: str) -> str:
    """Upload player avatar and return secure URL."""
    result = cloudinary.uploader.upload(
        file_bytes,
        folder="player-avatars",
        public_id=player_id,
        overwrite=True,
        resource_type="image",
        transformation=[
            {"width": 300, "height": 300, "crop": "fill", "gravity": "face"},
            {"quality": "auto"},
            {"fetch_format": "auto"},
        ],
    )
    return result["secure_url"]
