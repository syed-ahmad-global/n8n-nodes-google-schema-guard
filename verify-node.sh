#!/bin/bash

# Verification Script for n8n Custom Node Integration

echo "🔍 n8n Custom Node Verification"
echo "================================"
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

check_pass() {
    echo -e "${GREEN}✓ PASS:${NC} $1"
}

check_fail() {
    echo -e "${RED}✗ FAIL:${NC} $1"
}

check_warn() {
    echo -e "${YELLOW}⚠ WARN:${NC} $1"
}

echo "Checking build status..."
if [ -d "dist" ]; then
    check_pass "dist folder exists"
    if [ -f "dist/package.json" ]; then
        check_pass "dist/package.json exists"
    else
        check_fail "dist/package.json not found"
    fi
    if [ -d "dist/nodes/GoogleSheetsSchemaGuard" ]; then
        check_pass "GoogleSheetsSchemaGuard node compiled"
        if [ -f "dist/nodes/GoogleSheetsSchemaGuard/GoogleSheetsSchemaGuard.node.js" ]; then
            check_pass "Node JavaScript file exists"
        else
            check_fail "Node JavaScript file not found"
        fi
    else
        check_fail "GoogleSheetsSchemaGuard node not found in dist"
    fi
    if [ -f "dist/credentials/GoogleSheetsSchemaGuardOAuth2Api.credentials.js" ]; then
        check_pass "OAuth2 credentials file compiled"
    else
        check_fail "OAuth2 credentials file not found"
    fi
else
    check_fail "dist folder does not exist. Run 'npm run build' first."
fi

echo ""
echo "Checking Docker..."

if command -v docker &> /dev/null; then
    check_pass "Docker is installed"
else
    check_fail "Docker is not installed"
    exit 1
fi

if command -v docker-compose &> /dev/null; then
    check_pass "docker-compose is available"
else
    check_fail "docker-compose is not available"
    exit 1
fi

echo ""
echo "Checking n8n container..."

if docker ps | grep -q "n8n-custom-nodes"; then
    check_pass "n8n container is running"

    # Check if custom node is mounted
    MOUNT_CHECK=$(docker inspect n8n-custom-nodes 2>/dev/null | grep -c "custom-nodes/n8n-nodes-google-schema-guard" || true)
    if [ "$MOUNT_CHECK" -gt 0 ]; then
        check_pass "Custom node volume is mounted"
    else
        check_fail "Custom node volume is not mounted"
    fi

    # Check environment variable
    ENV_CHECK=$(docker inspect n8n-custom-nodes 2>/dev/null | grep -c "N8N_CUSTOM_EXTENSIONS" || true)
    if [ "$ENV_CHECK" -gt 0 ]; then
        check_pass "N8N_CUSTOM_EXTENSIONS environment variable is set"
    else
        check_fail "N8N_CUSTOM_EXTENSIONS environment variable is not set"
    fi

    echo ""
    echo "Container Details:"
    echo "  Container ID: $(docker ps -q --filter "name=n8n-custom-nodes")"
    echo "  Port: 5678"
    echo "  URL: http://localhost:5678"

elif docker ps -a | grep -q "n8n-custom-nodes"; then
    check_warn "n8n container exists but is not running"
    echo "  Start it with: docker-compose start"
else
    check_warn "n8n container is not created yet"
    echo "  Create it with: docker-compose up -d"
    echo "  Or run: ./start-n8n-with-custom-node.sh"
fi

echo ""
echo "Checking for port conflicts..."

if command -v lsof &> /dev/null; then
    if lsof -i :5678 &> /dev/null; then
        SERVICE=$(lsof -i :5678 | tail -n 1 | awk '{print $1}')
        check_warn "Port 5678 is in use by $SERVICE"
    else
        check_pass "Port 5678 is available"
    fi
fi

echo ""
echo "================================"
echo "Verification complete!"
echo ""
echo "Next steps:"
echo "1. If all checks passed: Open http://localhost:5678 in your browser"
echo "2. Search for 'GoogleSheetsSchemaGuard' in the node list"
echo "3. If issues found, check: docker-compose logs n8n"
echo ""
