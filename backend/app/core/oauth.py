import os
from authlib.integrations.starlette_client import OAuth
from starlette.config import Config

# For local development we might not have these set yet, so provide empty defaults
config = Config(environ={
    'GOOGLE_CLIENT_ID': os.getenv('GOOGLE_CLIENT_ID', ''),
    'GOOGLE_CLIENT_SECRET': os.getenv('GOOGLE_CLIENT_SECRET', ''),
    'MICROSOFT_CLIENT_ID': os.getenv('MICROSOFT_CLIENT_ID', ''),
    'MICROSOFT_CLIENT_SECRET': os.getenv('MICROSOFT_CLIENT_SECRET', ''),
})

oauth = OAuth(config)

oauth.register(
    name='google',
    server_metadata_url='https://accounts.google.com/.well-known/openid-configuration',
    client_kwargs={
        'scope': 'openid email profile'
    }
)

oauth.register(
    name='microsoft',
    server_metadata_url='https://login.microsoftonline.com/consumers/v2.0/.well-known/openid-configuration',
    client_kwargs={
        'scope': 'openid email profile'
    }
)
