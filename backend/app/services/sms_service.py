import logging

logger = logging.getLogger(__name__)

class SMSService:
    """
    A mocked service for sending SMS notifications.
    In a production environment, this would integrate with Twilio or AWS SNS.
    """
    
    @staticmethod
    def send_timetable_alert(context_name: str, phone_number: str = "+1234567890"):
        """
        Sends an SMS alert to users indicating that a new timetable is available.
        """
        message = f"Apex Institute Alert: A new Timetable has been published for {context_name}. Please check the portal."
        
        # MOCK SMS DISPATCH
        print("\n" + "="*50)
        print(f"[SMS SERVICE] Sending message to {phone_number}...")
        print(f"MESSAGE: {message}")
        print("[SMS SERVICE] Message dispatched successfully (Mocked).")
        print("="*50 + "\n")
        
        logger.info(f"SMS dispatched to {phone_number} regarding {context_name} timetable.")
        
        return True
