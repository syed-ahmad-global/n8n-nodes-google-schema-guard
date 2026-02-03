#!/bin/bash

# n8n Custom Node Integration Script
# This script helps you start n8n with your custom GoogleSheetsSchemaGuard node

set -e

echo "🚀 n8n Custom Node Integration Script"
echo "====================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    print_error "package.json not found. Please run this script from the n8n-nodes-starter directory."
    exit 1
fi

print_success "Found package.json in current directory"

# Check if dist folder exists
if [ ! -d "dist" ]; then
    echo ""
    echo "📦 Building node package..."
    npm run build
    print_success "Build complete"
else
    print_success "dist folder exists"
fi

# Check if docker-compose is available
if ! command -v docker-compose &> /dev/null; then
    print_error "docker-compose not found. Please install Docker Desktop."
    exit 1
fi

print_success "docker-compose is available"

# Check if there's an existing n8n container
EXISTING_CONTAINER=$(docker ps -q --filter "name=n8n")

if [ ! -z "$EXISTING_CONTAINER" ]; then
    echo ""
    print_warning "Existing n8n container detected!"
    echo ""
    echo "You have an existing n8n container running. To use your custom node, you need to:"
    echo ""
    echo "1. Stop the existing container:"
    echo "   docker stop $EXISTING_CONTAINER"
    echo ""
    echo "2. Remove the container (optional, data is preserved in volume):"
    echo "   docker rm $EXISTING_CONTAINER"
    echo ""
    echo "3. Then run this script again"
    echo ""
    read -p "Do you want to stop and remove the existing container now? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo "Stopping container..."
        docker stop $EXISTING_CONTAINER
        echo "Removing container..."
        docker rm $EXISTING_CONTAINER
        print_success "Container stopped and removed"
    else
        echo ""
        print_error "Cannot proceed with existing container running."
        echo "Please stop it manually and run this script again."
        exit 1
    fi
fi

echo ""
echo "🐳 Starting n8n with custom node..."
echo ""

# Start n8n with docker-compose
docker-compose up -d

# Wait for container to start
echo "Waiting for n8n to start..."
sleep 5

# Check if container is running
if docker ps | grep -q "n8n-custom-nodes"; then
    print_success "n8n container is running!"
    echo ""
    echo "🎉 Setup complete!"
    echo ""
    echo "Your n8n instance is now available at: http://localhost:5678"
    echo ""
    echo "To verify your custom node:"
    echo "1. Open http://localhost:5678 in your browser"
    echo "2. Create a new workflow"
    echo "3. Click 'Add node'"
    echo "4. Search for 'GoogleSheetsSchemaGuard' or 'Schema Guard'"
    echo ""
    echo "Useful commands:"
    echo "  View logs:    docker-compose logs -f n8n"
    echo "  Stop n8n:     docker-compose stop"
    echo "  Restart n8n:  docker-compose restart"
    echo ""
    echo "For more information, see DOCKER_INTEGRATION.md"
    echo ""
else
    print_error "Failed to start n8n container"
    echo ""
    echo "Check the logs for errors:"
    echo "  docker-compose logs n8n"
    exit 1
fi
