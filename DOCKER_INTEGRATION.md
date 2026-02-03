# n8n Docker Integration Guide

This guide explains how to run n8n with your custom `GoogleSheetsSchemaGuard` node using Docker.

## Prerequisites

- Docker Desktop installed and running
- Docker Compose (usually included with Docker Desktop)
- Your node package built (`npm run build`)

## Quick Start

### 1. Build Your Node

```bash
npm run build
```

This creates the `/dist` folder with your compiled node.

### 2. Start n8n with Docker Compose

```bash
docker-compose up -d
```

This will:
- Pull the latest n8n Docker image
- Mount your `/dist` folder into the container
- Start n8n on `http://localhost:5678`

### 3. Access n8n

Open your browser and navigate to: `http://localhost:5678`

### 4. Verify Your Custom Node

1. Create a new workflow in n8n
2. Click "Add node"
3. Search for "GoogleSheetsSchemaGuard" or "Schema Guard"
4. Your custom node should appear in the node list

## Docker Commands

### View Logs

```bash
# View real-time logs
docker-compose logs -f n8n

# View last 100 lines
docker-compose logs --tail=100 n8n
```

### Stop n8n

```bash
docker-compose stop
```

### Restart n8n

```bash
docker-compose restart
```

### Stop and Remove Containers

```bash
docker-compose down
```

**Warning**: This will remove the containers but keep your data in the Docker volume.

### Remove Everything (Including Data)

```bash
docker-compose down -v
```

**Warning**: This will delete all n8n data including workflows and credentials.

## Configuration

### Environment Variables

You can customize n8n by modifying the `environment` section in `docker-compose.yml`:

```yaml
environment:
  - N8N_HOST=localhost          # n8n host
  - N8N_PORT=5678               # n8n port
  - N8N_PROTOCOL=http           # http or https
  - NODE_ENV=production         # production or development
  - N8N_CUSTOM_EXTENSIONS=/custom-nodes  # Custom nodes directory
  - GENERIC_TIMEZONE=UTC        # Timezone
```

### Enable Basic Authentication (Optional)

Uncomment these lines in `docker-compose.yml`:

```yaml
- N8N_BASIC_AUTH_ACTIVE=true
- N8N_BASIC_AUTH_USER=admin
- N8N_BASIC_AUTH_PASSWORD=your_secure_password
```

### Change Port

If port 5678 is already in use, modify the `ports` section:

```yaml
ports:
  - "5679:5678"  # Use localhost:5679 instead
```

## Troubleshooting

### Node Doesn't Appear in n8n

1. **Check container logs:**
   ```bash
   docker-compose logs n8n | grep -i error
   ```

2. **Verify the build:**
   ```bash
   ls -la dist/
   ```
   Ensure `package.json` and node files exist.

3. **Check volume mount:**
   ```bash
   docker inspect n8n-custom-nodes | grep -A 10 Mounts
   ```
   Verify the mount path is correct.

4. **Restart container:**
   ```bash
   docker-compose restart
   ```

### Build Errors

```bash
# Clean and rebuild
rm -rf dist
npm run build
```

### OAuth2 Credentials Not Working

1. Ensure Google Sheets API is enabled in your Google Cloud project
2. Verify redirect URIs match your n8n instance URL (e.g., `http://localhost:5678/rest/oauth2-credential/callback`)
3. Check that your OAuth2 client is configured correctly in Google Cloud Console

### Port Already in Use

If you get a "port already in use" error:

1. Find what's using port 5678:
   ```bash
   sudo lsof -i :5678
   ```

2. Either stop the other service or change the port in `docker-compose.yml`

### Container Won't Start

1. Check if Docker is running: `docker ps`
2. View logs: `docker-compose logs n8n`
3. Try removing and recreating:
   ```bash
   docker-compose down
   docker-compose up -d
   ```

## Updating Your Node

When you make changes to your node code:

1. Rebuild the node:
   ```bash
   npm run build
   ```

2. Restart the container:
   ```bash
   docker-compose restart
   ```

The changes will be immediately available since the `/dist` folder is mounted as a volume.

## Data Persistence

n8n data (workflows, credentials, settings) is stored in a Docker volume named `n8n_data`. This persists even when you stop or remove the container.

To backup your data:

```bash
# Copy data from volume to a local directory
docker run --rm -v n8n_data:/data -v $(pwd):/backup alpine tar czf /backup/n8n-backup.tar.gz -C /data .
```

To restore:

```bash
# Copy data from backup to volume
docker run --rm -v n8n_data:/data -v $(pwd):/backup alpine tar xzf /backup/n8n-backup.tar.gz -C /data
```

## Alternative Installation Methods

### Option 2: Install via npm in Container

If you prefer to install the package as a module, uncomment this line in `docker-compose.yml`:

```yaml
command: sh -c "npm install /custom-nodes/n8n-nodes-google-schema-guard && n8n start"
```

This will install the package in the container's node_modules instead of using it directly from the mount.

### Option 3: Use npm Link

For development, you can use npm link:

1. In your node directory:
   ```bash
   npm link
   ```

2. Modify `docker-compose.yml`:
   ```yaml
   volumes:
     - ~/.npm:/home/node/.npm
     - n8n_data:/home/node/.n8n
   command: sh -c "npm link n8n-nodes-google-schema-guard && n8n start"
   ```

## Resources

- [n8n Documentation](https://docs.n8n.io/)
- [n8n Docker Hub](https://hub.docker.com/r/n8nio/n8n)
- [n8n Community Nodes](https://community.n8n.io/)
- [Google Sheets API Documentation](https://developers.google.com/sheets/api)

## License

MIT
