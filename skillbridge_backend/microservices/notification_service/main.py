"""
microservices/notification_service/main.py
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SERVICE DE NOTIFICATIONS — Microservice indépendant
Gère l'envoi d'emails, SMS, et notifications push
Communique avec le backend Django via API REST ou messages queue (Redis)

Stack : FastAPI + Celery + Redis
"""

from fastapi import FastAPI, BackgroundTasks, HTTPException
from pydantic import BaseModel, EmailStr
from typing import Optional, Literal
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
import os

app = FastAPI(
    title="SkillBridge — Service de Notifications",
    description="Microservice d'envoi de notifications (email, SMS)",
    version="1.0.0",
)


# ─── SCHÉMAS ───────────────────────────────────────────────────

class EmailNotification(BaseModel):
    to_email:   EmailStr
    to_name:    str
    event_type: Literal[
        "welcome",
        "new_application",
        "application_accepted",
        "application_rejected",
        "payment_received",
        "payment_released",
        "new_review",
        "job_completed",
    ]
    context:    dict = {}


class NotificationResponse(BaseModel):
    success: bool
    message: str


# ─── TEMPLATES EMAIL ───────────────────────────────────────────

EMAIL_TEMPLATES = {
    "welcome": {
        "subject": "🎉 Bienvenue sur SkillBridge !",
        "body": lambda ctx: f"""
        <h2>Bonjour {ctx.get('name')} !</h2>
        <p>Votre compte SkillBridge a été créé avec succès.</p>
        <p>Rôle : <strong>{ctx.get('role', 'Utilisateur')}</strong></p>
        <a href="https://skillbridge.tn/login" style="background:#00d4aa;color:#000;padding:12px 24px;border-radius:8px;text-decoration:none;">
          Se connecter
        </a>
        """
    },
    "new_application": {
        "subject": "📨 Nouvelle candidature sur votre mission",
        "body": lambda ctx: f"""
        <h2>Nouvelle candidature reçue !</h2>
        <p>Le freelance <strong>{ctx.get('freelance_name')}</strong> a postulé à votre mission :</p>
        <p><strong>{ctx.get('job_title')}</strong></p>
        <p>Tarif proposé : <strong>{ctx.get('proposed_rate')} DT</strong></p>
        <p>Délai estimé : <strong>{ctx.get('estimated_days')} jours</strong></p>
        <a href="https://skillbridge.tn/jobs/{ctx.get('job_id')}/applications"
           style="background:#00d4aa;color:#000;padding:12px 24px;border-radius:8px;text-decoration:none;">
          Voir la candidature
        </a>
        """
    },
    "application_accepted": {
        "subject": "✅ Votre candidature a été acceptée !",
        "body": lambda ctx: f"""
        <h2>Félicitations {ctx.get('freelance_name')} !</h2>
        <p>Votre candidature pour la mission <strong>{ctx.get('job_title')}</strong> a été acceptée.</p>
        <p>Vous pouvez maintenant commencer à travailler avec votre client.</p>
        <a href="https://skillbridge.tn/dashboard"
           style="background:#00d4aa;color:#000;padding:12px 24px;border-radius:8px;text-decoration:none;">
          Accéder au tableau de bord
        </a>
        """
    },
    "payment_received": {
        "subject": "💰 Paiement reçu et sécurisé",
        "body": lambda ctx: f"""
        <h2>Paiement sécurisé !</h2>
        <p>Le client a déposé <strong>{ctx.get('amount')} DT</strong> en séquestre pour la mission :</p>
        <p><strong>{ctx.get('job_title')}</strong></p>
        <p>Ce montant vous sera versé après validation de votre livraison.</p>
        """
    },
    "payment_released": {
        "subject": "💸 Votre paiement a été libéré !",
        "body": lambda ctx: f"""
        <h2>Paiement reçu !</h2>
        <p>Le montant de <strong>{ctx.get('freelance_amount')} DT</strong> a été libéré pour la mission :</p>
        <p><strong>{ctx.get('job_title')}</strong></p>
        <p>Commission plateforme : {ctx.get('platform_fee')} DT</p>
        """
    },
}


# ─── SERVICE EMAIL ─────────────────────────────────────────────

def send_email(to_email: str, to_name: str, subject: str, html_body: str):
    """Envoi réel via SMTP"""
    smtp_host = os.getenv("SMTP_HOST", "smtp.gmail.com")
    smtp_port = int(os.getenv("SMTP_PORT", 587))
    smtp_user = os.getenv("SMTP_USER", "")
    smtp_pass = os.getenv("SMTP_PASS", "")

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"]    = f"SkillBridge <{smtp_user}>"
    msg["To"]      = f"{to_name} <{to_email}>"

    # Base HTML template
    full_html = f"""
    <!DOCTYPE html>
    <html>
    <head><meta charset="UTF-8"></head>
    <body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;background:#f5f5f5;">
      <div style="background:#0a0f1e;padding:20px;border-radius:12px 12px 0 0;text-align:center;">
        <h1 style="color:#00d4aa;margin:0;font-size:24px;">SkillBridge</h1>
      </div>
      <div style="background:#fff;padding:30px;border-radius:0 0 12px 12px;">
        {html_body}
        <hr style="margin:30px 0;border:none;border-top:1px solid #eee;">
        <p style="color:#999;font-size:12px;text-align:center;">
          © 2025 SkillBridge — La plateforme freelance tunisienne<br>
          <a href="https://skillbridge.tn">skillbridge.tn</a>
        </p>
      </div>
    </body>
    </html>
    """

    msg.attach(MIMEText(full_html, "html", "utf-8"))

    with smtplib.SMTP(smtp_host, smtp_port) as server:
        server.ehlo()
        server.starttls()
        server.login(smtp_user, smtp_pass)
        server.sendmail(smtp_user, to_email, msg.as_string())


# ─── ENDPOINTS ─────────────────────────────────────────────────

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "notification-service"}


@app.post("/notify/email", response_model=NotificationResponse)
async def send_notification(
    notification: EmailNotification,
    background_tasks: BackgroundTasks
):
    """
    Envoyer une notification email en arrière-plan
    Appelé par le backend Django après chaque événement important
    """
    template = EMAIL_TEMPLATES.get(notification.event_type)
    if not template:
        raise HTTPException(status_code=400, detail=f"Type d'événement inconnu : {notification.event_type}")

    subject   = template["subject"]
    html_body = template["body"](notification.context)

    # Envoi en arrière-plan (non-bloquant)
    background_tasks.add_task(
        send_email,
        notification.to_email,
        notification.to_name,
        subject,
        html_body,
    )

    return NotificationResponse(
        success=True,
        message=f"Notification '{notification.event_type}' mise en file d'attente pour {notification.to_email}"
    )


@app.post("/notify/batch")
async def send_batch_notifications(
    notifications: list[EmailNotification],
    background_tasks: BackgroundTasks
):
    """Envoi groupé de notifications"""
    for notif in notifications:
        template  = EMAIL_TEMPLATES.get(notif.event_type)
        if template:
            subject   = template["subject"]
            html_body = template["body"](notif.context)
            background_tasks.add_task(send_email, notif.to_email, notif.to_name, subject, html_body)

    return {"success": True, "queued": len(notifications)}