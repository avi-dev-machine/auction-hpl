"""Email (SMTP/aiosmtplib) and WhatsApp (Twilio) notification service."""
import aiosmtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.core.config import settings
import logging

logger = logging.getLogger(__name__)


async def send_email(to_email: str, subject: str, html_body: str) -> bool:
    """Send an HTML email via SMTP. Returns True on success."""
    if not settings.SMTP_USER or not settings.SMTP_PASSWORD:
        logger.warning("SMTP credentials not configured, skipping email.")
        return False
    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = settings.SMTP_USER
        msg["To"] = to_email
        msg.attach(MIMEText(html_body, "html"))

        await aiosmtplib.send(
            msg,
            hostname=settings.SMTP_HOST,
            port=settings.SMTP_PORT,
            username=settings.SMTP_USER,
            password=settings.SMTP_PASSWORD,
            start_tls=True,
        )
        logger.info(f"Email sent to {to_email}")
        return True
    except Exception as e:
        logger.error(f"Failed to send email to {to_email}: {e}")
        return False


async def send_verification_email(to_email: str, full_name: str) -> bool:
    subject = "🏆 Heritage Premier League — Payment Verified!"
    html = f"""
    <div style="font-family:Inter,sans-serif;background:#050816;color:#fff;padding:32px;border-radius:12px;">
      <h1 style="color:#ff0088;">Heritage Premier League</h1>
      <h2>Hi {full_name},</h2>
      <p style="font-size:16px;">Your payment has been <strong style="color:#00cfff;">verified</strong>! 🎉</p>
      <p>You are now registered for <strong>The Heritage Premier League — 6th June 2026</strong>.</p>
      <p>Login to access your player dashboard and track your auction status in real-time.</p>
      <a href="http://localhost:3000/login"
         style="display:inline-block;margin-top:16px;padding:12px 24px;
                background:linear-gradient(135deg,#ff0088,#00cfff);
                color:#fff;border-radius:8px;text-decoration:none;font-weight:bold;">
        Go to Dashboard →
      </a>
      <hr style="margin:32px 0;border-color:#1a1a2e;">
      <p style="color:#888;font-size:12px;">Heritage Premier League | Gods Turf | 6th June 2026</p>
    </div>
    """
    return await send_email(to_email, subject, html)


async def send_sold_email(to_email: str, full_name: str, team_name: str, sold_price: int) -> bool:
    subject = f"⚽ You've been sold to {team_name}!"
    html = f"""
    <div style="font-family:Inter,sans-serif;background:#050816;color:#fff;padding:32px;border-radius:12px;">
      <h1 style="color:#ff0088;">Heritage Premier League</h1>
      <h2>Congratulations, {full_name}! 🎉</h2>
      <p style="font-size:18px;">You've been <strong style="color:#00cfff;">SOLD</strong> at auction!</p>
      <table style="margin:16px 0;border-collapse:collapse;">
        <tr><td style="padding:8px;color:#888;">Team</td>
            <td style="padding:8px;font-weight:bold;color:#ff0088;">{team_name}</td></tr>
        <tr><td style="padding:8px;color:#888;">Sold Price</td>
            <td style="padding:8px;font-weight:bold;color:#00cfff;">₹{sold_price}</td></tr>
      </table>
      <p>Check your player dashboard for full team details.</p>
      <hr style="margin:32px 0;border-color:#1a1a2e;">
      <p style="color:#888;font-size:12px;">Heritage Premier League | Gods Turf | 6th June 2026</p>
    </div>
    """
    return await send_email(to_email, subject, html)


# ── WhatsApp via Twilio ─────────────────────────────────────────────────────

def send_whatsapp(to_phone: str, message: str) -> bool:
    """Send WhatsApp message via Twilio. Phone must be in E.164 format."""
    if not settings.TWILIO_ACCOUNT_SID or not settings.TWILIO_AUTH_TOKEN:
        logger.warning("Twilio credentials not configured, skipping WhatsApp.")
        return False
    try:
        from twilio.rest import Client
        client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
        # Ensure phone is in whatsapp: format
        to_num = f"whatsapp:{to_phone}" if not to_phone.startswith("whatsapp:") else to_phone
        client.messages.create(
            body=message,
            from_=settings.TWILIO_WHATSAPP_FROM,
            to=to_num,
        )
        logger.info(f"WhatsApp sent to {to_phone}")
        return True
    except Exception as e:
        logger.error(f"Failed to send WhatsApp to {to_phone}: {e}")
        return False


def send_verification_whatsapp(phone: str, full_name: str) -> bool:
    msg = (
        f"🏆 *Heritage Premier League*\n\n"
        f"Hi {full_name}!\n"
        f"Your payment has been *verified* ✅\n\n"
        f"You are now registered for HPL — 6th June 2026 at Gods Turf.\n"
        f"Login to access your dashboard and track your auction status live!\n\n"
        f"_Honor the Past. Play for the Legacy._"
    )
    return send_whatsapp(phone, msg)


def send_sold_whatsapp(phone: str, full_name: str, team_name: str, sold_price: int) -> bool:
    msg = (
        f"⚽ *Heritage Premier League — SOLD!*\n\n"
        f"Congratulations {full_name}! 🎉\n"
        f"You've been *SOLD* at auction!\n\n"
        f"🏟 *Team:* {team_name}\n"
        f"💰 *Price:* ₹{sold_price}\n\n"
        f"Check your dashboard for team details."
    )
    return send_whatsapp(phone, msg)
