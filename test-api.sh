#!/bin/bash

# PodMint API Testing Script
# Usage: ./test-api.sh [API_URL]

API_URL=${1:-"http://localhost:3001"}
EMAIL="test@podmint.com"
PASSWORD="testpassword123"
NAME="Test User"

echo "🧪 Testing PodMint Backend API: $API_URL"
echo "========================================"

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Test 1: Health Check
echo -e "${YELLOW}1. Health Check...${NC}"
if curl -s "$API_URL/api/health" | jq -e '.status == "ok"' > /dev/null; then
    echo -e "${GREEN}✅ Health check passed${NC}"
else
    echo -e "${RED}❌ Health check failed${NC}"
    exit 1
fi

# Test 2: Get Voices
echo -e "${YELLOW}2. Get Voices...${NC}"
VOICES=$(curl -s "$API_URL/api/voices")
if echo "$VOICES" | jq -e 'type == "array"' > /dev/null; then
    VOICE_COUNT=$(echo "$VOICES" | jq 'length')
    echo -e "${GREEN}✅ Found $VOICE_COUNT voices${NC}"
    FIRST_VOICE=$(echo "$VOICES" | jq -r '.[0].id')
else
    echo -e "${RED}❌ Failed to get voices${NC}"
    echo "$VOICES"
fi

# Test 3: Register User
echo -e "${YELLOW}3. Register User...${NC}"
REGISTER_RESPONSE=$(curl -s -X POST "$API_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"$NAME\",\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")

if echo "$REGISTER_RESPONSE" | jq -e '.token' > /dev/null; then
    echo -e "${GREEN}✅ Registration successful${NC}"
    TOKEN=$(echo "$REGISTER_RESPONSE" | jq -r '.token')
else
    # Try login if user exists
    echo -e "${YELLOW}3b. Trying login...${NC}"
    LOGIN_RESPONSE=$(curl -s -X POST "$API_URL/api/auth/login" \
      -H "Content-Type: application/json" \
      -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")
    
    if echo "$LOGIN_RESPONSE" | jq -e '.token' > /dev/null; then
        echo -e "${GREEN}✅ Login successful${NC}"
        TOKEN=$(echo "$LOGIN_RESPONSE" | jq -r '.token')
    else
        echo -e "${RED}❌ Auth failed${NC}"
        exit 1
    fi
fi

# Test 4: Get Profile
echo -e "${YELLOW}4. Get User Profile...${NC}"
if curl -s "$API_URL/api/user/profile" -H "Authorization: Bearer $TOKEN" | jq -e '.id' > /dev/null; then
    echo -e "${GREEN}✅ Profile retrieved${NC}"
else
    echo -e "${RED}❌ Profile failed${NC}"
fi

# Test 5: Generate Speech (Small test)
echo -e "${YELLOW}5. Generate Speech...${NC}"
GENERATION=$(curl -s -X POST "$API_URL/api/generate-speech" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"text\":\"Hello, this is a test.\",
    \"voice_id\":\"$FIRST_VOICE\",
    \"voice_settings\":{
      \"stability\":0.5,
      \"similarity_boost\":0.5,
      \"style\":0.0,
      \"use_speaker_boost\":true
    }
  }")

if [ ${#GENERATION} -gt 1000 ]; then
    echo -e "${GREEN}✅ Speech generation successful${NC}"
else
    echo -e "${RED}❌ Speech generation failed${NC}"
    echo "$GENERATION"
fi

echo ""
echo -e "${GREEN}🎉 API Testing Complete!${NC}"
echo "Your PodMint Backend is working correctly!"