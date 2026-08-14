import logging
import uuid

logger = logging.getLogger(__name__)

class EmailService:
    """
    Mock Email Service for MVP/Development.
    In production, swap this out to connect to AWS SES or SendGrid.
    """
    @staticmethod
    async def send_setup_code(email: str, setup_code: str, first_name: str, context: str = "Faculty"):
        """
        Sends the one-time setup code.
        """
        subject = f"Your Smart Timetable Setup Code"
        body = f"""
        Hello {first_name},

        Welcome to the Smart Timetable System! 
        Your {context} account has been provisioned.

        To set your password and log in, please use the following One-Time Setup Code:
        
        {setup_code}

        If you did not request this, please ignore this email.

        Best regards,
        The Smart Timetable Admin Team
        """
        
        # Log to terminal for easy viewing during development
        print("\n" + "="*50)
        print(f"[MOCK EMAIL] EMAIL INTERCEPTED")
        print(f"To: {email}")
        print(f"Subject: {subject}")
        print("-" * 50)
        print(body)
        print("="*50 + "\n")
        
        logger.info(f"Mock email sent to {email} with setup code {setup_code}")
        return True

    @staticmethod
    async def send_forgot_password(email: str, setup_code: str, first_name: str):
        """
        Sends the forgot password setup code.
        """
        subject = f"Smart Timetable - Password Reset Request"
        body = f"""
        Hello {first_name},

        We received a request to reset your password. 
        Please use the following Setup Code to create a new password:
        
        {setup_code}

        If you did not request this, please ignore this email.

        Best regards,
        The Smart Timetable Admin Team
        """
        
        print("\n" + "="*50)
        print(f"[MOCK EMAIL] EMAIL INTERCEPTED")
        print(f"To: {email}")
        print(f"Subject: {subject}")
        print("-" * 50)
        print(body)
        print("="*50 + "\n")
        
        logger.info(f"Mock reset email sent to {email}")
        return True
