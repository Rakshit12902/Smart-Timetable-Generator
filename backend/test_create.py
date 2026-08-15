from fastapi.testclient import TestClient
import asyncio
from app.main import app
from app.database import async_session
from sqlalchemy import text

client = TestClient(app)

def test_create():
    # Login as rakshitkatiyar808@gmail.com
    response = client.post("/api/v1/auth/login", data={"username": "rakshitkatiyar808@gmail.com", "password": "rakshit"})
    if response.status_code != 200:
        print("Login failed:", response.json())
        # Try password123
        response = client.post("/api/v1/auth/login", data={"username": "rakshitkatiyar808@gmail.com", "password": "password123"})
        if response.status_code != 200:
            print("Login failed with password123 too:", response.json())
            return
            
    token = response.json()["access_token"]
    
    # Create department
    data = {
        'code': 'TEST',
        'name': 'Test Dept',
        'hod': 'test@demo.com',
        'hod_name': 'Test HOD',
        'institution_id': '11111111-1111-1111-1111-111111111111'
    }
    
    res = client.post(
        "/api/v1/departments/", 
        json=data,
        headers={"Authorization": f"Bearer {token}"}
    )
    
    print(res.status_code)
    print(res.json())

test_create()
