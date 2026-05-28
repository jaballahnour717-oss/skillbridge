# users/notifications.py
# Utilitaire pour appeler le microservice de notifications

import requests
import logging

logger = logging.getLogger(__name__)

NOTIFICATION_URL = "http://localhost:8001"


def send_notification(to_email: str, to_name: str, event_type: str, context: dict):
    """
    Envoyer une notification email via le microservice.
    Silencieux en cas d'erreur (non bloquant).
    """
    try:
        requests.post(
            f"{NOTIFICATION_URL}/notify/email",
            json={
                "to_email":   to_email,
                "to_name":    to_name,
                "event_type": event_type,
                "context":    context,
            },
            timeout=3,  # Ne pas bloquer Django plus de 3 secondes
        )
    except Exception as e:
        # Ne jamais faire planter Django si le service de notif est down
        logger.warning(f"[NOTIFICATION] Échec envoi {event_type} à {to_email}: {e}")


# ─── FONCTIONS MÉTIER ──────────────────────────────────────────

def notify_welcome(user):
    """Envoyé après inscription"""
    send_notification(
        to_email=user.email,
        to_name=user.get_full_name(),
        event_type="welcome",
        context={
            "name": user.get_full_name(),
            "role": "Client" if user.role == "client" else "Freelance",
        }
    )


def notify_new_application(job, application):
    """Envoyé au client quand un freelance postule"""
    send_notification(
        to_email=job.client.email,
        to_name=job.client.get_full_name(),
        event_type="new_application",
        context={
            "freelance_name": application.freelance.get_full_name(),
            "job_title":      job.title,
            "job_id":         job.id,
            "proposed_rate":  str(application.proposed_rate),
            "estimated_days": application.estimated_days,
        }
    )


def notify_application_accepted(application):
    """Envoyé au freelance quand sa candidature est acceptée"""
    send_notification(
        to_email=application.freelance.email,
        to_name=application.freelance.get_full_name(),
        event_type="application_accepted",
        context={
            "freelance_name": application.freelance.get_full_name(),
            "job_title":      application.job.title,
            "job_id":         application.job.id,
        }
    )


def notify_payment_received(payment):
    """Envoyé au freelance quand un paiement est mis en séquestre"""
    send_notification(
        to_email=payment.freelance.email,
        to_name=payment.freelance.get_full_name(),
        event_type="payment_received",
        context={
            "amount":    str(payment.amount),
            "job_title": payment.job.title,
        }
    )


def notify_payment_released(payment):
    """Envoyé au freelance quand le paiement est libéré"""
    send_notification(
        to_email=payment.freelance.email,
        to_name=payment.freelance.get_full_name(),
        event_type="payment_released",
        context={
            "freelance_amount": str(payment.freelance_amount),
            "platform_fee":     str(payment.platform_fee),
            "job_title":        payment.job.title,
        }
    )


def notify_new_review(review):
    """Envoyé au freelance quand il reçoit un avis"""
    send_notification(
        to_email=review.freelance.email,
        to_name=review.freelance.get_full_name(),
        event_type="new_review",
        context={
            "client_name":    review.client.get_full_name(),
            "job_title":      review.job.title,
            "rating":         review.rating,
            "comment":        review.comment,
        }
    )