"""Run locally as project operator, never as a web endpoint."""
import argparse,os
import firebase_admin
from firebase_admin import credentials,auth
p=argparse.ArgumentParser(); p.add_argument('uid'); p.add_argument('role',choices=['customer','agent','admin']); a=p.parse_args()
project=os.environ['SF_FIREBASE_PROJECT_ID']; cred=credentials.Certificate(os.environ['GOOGLE_APPLICATION_CREDENTIALS'])
if cred.project_id!=project or os.getenv('FIREBASE_AUTH_EMULATOR_HOST'): raise SystemExit('Check Firebase project and emulator configuration.')
firebase_admin.initialize_app(cred,{'projectId':project}); user=auth.get_user(a.uid)
if input(f'Set {a.uid} in {project} to {a.role}? Type YES: ')!='YES': raise SystemExit('Cancelled.')
claims=dict(user.custom_claims or {}); claims['supportflowRole']=a.role
auth.set_custom_user_claims(a.uid,claims); auth.revoke_refresh_tokens(a.uid)
print('Role updated. User must sign in again. No password or token printed.')
