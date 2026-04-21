# BabyBites Auth Testing Playbook

## MongoDB Verification
```
mongosh
use test_database
db.users.find({role: "admin"}).pretty()
```
Verify: bcrypt hash starts with `$2b$`, index exists on users.email (unique).

## API Testing (Bearer token for mobile)
```
# Register
curl -X POST http://localhost:8001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"parent@test.com","password":"test12345","baby_name":"Luna","baby_age_months":9}'

# Login
curl -X POST http://localhost:8001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@babybites.com","password":"admin123"}'
# Save the access_token from response

# Me
curl http://localhost:8001/api/auth/me -H "Authorization: Bearer <TOKEN>"
```

## Test credentials
See /app/memory/test_credentials.md
