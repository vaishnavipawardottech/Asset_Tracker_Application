# Asset Tracker

Asset Tracker is an organizational asset management platform designed to simplify how companies manage, allocate, and monitor their physical assets throughout their lifecycle. It provides a centralized system for maintaining asset records, tracking ownership, monitoring availability, and managing employee asset requirements.

The platform brings employees, managers, and IT administrators together through role-based access and structured workflows. Employees can submit asset or maintenance requests, managers can review and approve requests, and IT administrators can manage inventory, employee records, and asset allocation. This creates a more organized and transparent approach to asset management, reducing manual coordination and improving visibility into organizational resources.

In simple terms, Asset Tracker helps an organization answer: what equipment do we have, who is using it, and what equipment or repairs have been requested?

## What the platform provides

- **Authentication and account security:** email-and-password sign-in, bcrypt password hashing, short-lived JWT access tokens, refresh-token rotation through an HttpOnly cookie, logout, and protected application and API routes.
- **Role-aware access:** permissions are assigned to database-backed roles and checked by API routes and controllers. The interface presents role-specific navigation and dashboards.
- **User and department administration:** create and view organizational users, assign employees to departments and managers, and manage department records.
- **Asset lifecycle management:** record assets and serial numbers, track availability and maintenance state, assign assets to employees, and view assignment details.
- **Request workflows:** create asset or maintenance requests, follow approval and processing status, assign requests to handlers, and review request comments and history.
- **Personal profile:** view and update contact details, department and reporting information, and change the account password.
- **Operational visibility:** role-specific dashboards summarize the users, assets, requests, and statuses available to that role.
- **Container and deployment support:** Docker Compose for local services, Kubernetes manifests in `kind/`, and GitHub Actions workflows for checks, security scanning, image publishing, and deployment.

## Roles and access

The database seeds four roles and their permissions. Access is enforced by the backend; hiding a page or action in the frontend is not the security boundary.

| Role | Typical capabilities |
| --- | --- |
| **Super Admin** | Organization-wide access; manage users, departments, assets, and requests; create Managers and IT Admins; view the administrative dashboard. |
| **Manager** | View employees and assets in the permitted organizational scope; create department employees; review and approve or reject employee requests; use the manager dashboard. |
| **IT Admin** | Manage inventory, create and update assets, assign assets to employees, and process assigned requests; use the IT dashboard. |
| **Employee** | View personal assets, create and track personal requests, and comment on requests; use the employee dashboard. |

Permissions such as `asset.view_all`, `asset.assign`, `employee.create_department`, `request.approve`, and `request.resolve` define the actions available to each role. Super Admin receives all permissions defined in the seed data. A user's roles and effective permissions are included in authenticated user data and access-token claims.

## Screenshots

### Login
![Login](docs/LoginPage.png)

### Role-specific views

### Super Admin

![SuperAdminDashboard](docs/SuperAdminDashboard.png)
![Departments](docs/Departments.png)
![AssetSA](docs/AssetSA.png)
![AssetSA2](docs/AssetSA2.png)
![RequestsSA](docs/RequestsSA.png)
![RequestsSA2](docs/RequestsSA2.png)
![RequestsSA3](docs/RequestsSA3.png)

### Manager

![ManagerDashboard](docs/ManagerDashboard.png)
![EmployeesM](docs/EmployeesM.png)
![RequestsM](docs/RequestsM.png)
![AssetsM](docs/AssetsM.png)
![ManagerProfile](docs/ManagerProfile.png)

### IT Admin

![ITAdminDashboard](docs/ITAdminDashboard.png)
![AssetsIT](docs/AssetsIT.png)
![RequestsIT](docs/RequestsIT.png)
![ITAProfile](docs/ITAProfile.png)

### Employee

![EmployeeDashboard](docs/EmployeeDashboard.png)
![AssetsE](docs/AssetsE.png)
![RequestsE](docs/RequestsE.png)
![EmployeeProfile](docs/EmployeeProfile.png)

## Application architecture

```mermaid
flowchart LR
    User[User / browser] -->|HTTP| UI[React + Vite frontend<br/>port 5173]
    UI -->|JSON API /api<br/>Bearer access token| API[Express API<br/>port 5000]
    UI <-->|Refresh cookie| API
    API -->|SQL via pg| DB[(PostgreSQL<br/>port 5432)]
    DB --- Schema[Users, departments,<br/>roles, permissions,<br/>assets, requests]
```

The frontend provides role-aware pages and calls the Express API. The API authenticates requests, applies role and permission checks, and reads or writes PostgreSQL records. PostgreSQL initialization and seed scripts are under `backend/init/postgres/`. In Docker Compose, the services share a private network; the database also has a configurable host port for local administration.

## Application modules

### Authentication and account profile

- Sign in with an email address and password.
- Passwords are stored as bcrypt hashes.
- Authenticated API requests use short-lived JWT access tokens; refresh tokens are managed through an HttpOnly cookie.
- Protected frontend routes and backend APIs require authentication.
- Users can view and update their profile, including contact details, and change their password.
- The profile displays the user's role, department, designation, reporting manager, account status, and member-since date.

### Role-based access control

The application has four roles: Super Admin, Manager, IT Admin, and Employee. Each role receives the permissions needed for its work, and the backend checks permissions before allowing protected actions.

| Role | Main responsibilities |
| --- | --- |
| **Super Admin** | Oversee the organization, create Managers and IT Admins, manage departments and users, and access organization-wide asset and request information. |
| **Manager** | View department employees, add employees to the department, review employee requests, and approve or reject requests. |
| **IT Admin** | Maintain the equipment inventory, assign assets, and handle approved asset and maintenance requests. |
| **Employee** | View personal assets, request equipment or maintenance, and track and comment on permitted requests. |

### Role-specific dashboards

- **Super Admin dashboard:** organization-level user, asset, and request summaries, including recent activity and status totals.
- **Manager dashboard:** department and employee information with request approval visibility.
- **IT Admin dashboard:** asset inventory and request-processing information.
- **Employee dashboard:** personal asset and request information.

### User and department management

- Create and view employees, Managers, and IT Admins according to the acting user's permissions.
- Store employee department, designation, and reporting-manager information.
- Create departments and view the employees and Managers associated with a department.
- View employee details and the assets assigned to an employee.

### Asset management

- Create and update asset records with a name, type, serial number, and purchase date.
- Track asset status: `AVAILABLE`, `ASSIGNED`, `UNDER_MAINTENANCE`, `RETIRED`, or `LOST`.
- Assign assets to employees and view assignment details.
- Employees can view assets assigned to them; inventory-wide access and changes depend on role permissions.

### Asset and maintenance requests

- Submit asset requests and maintenance requests with a description and priority.
- Track request status from approval through processing and completion.
- Managers can approve or reject requests in their scope.
- IT Admins can be assigned requests and process the related asset work.
- Add comments and review request status history.
- View and act on requests according to role permissions and request ownership or scope.

## Technology

| Area | Technologies |
| --- | --- |
| Frontend | React 19, React Router, Vite, Tailwind CSS, Axios, Lucide React |
| Backend | Node.js 22, Express 5, PostgreSQL (`pg`), `jsonwebtoken`, `bcryptjs` |
| Testing and quality | Vitest, ESLint |
| Delivery | Docker, Docker Compose, GitHub Actions, Kubernetes |

## Repository structure

```text
.
├── backend/
│   ├── init/postgres/       # Database schema and seed scripts
│   └── src/
│       ├── config/          # Database connection
│       ├── controllers/     # Authentication and business logic
│       ├── middlewares/     # Authentication middleware
│       ├── routes/          # Express API routes and permission gates
│       └── server.js        # API entry point
├── frontend/
│   └── src/
│       ├── components/      # Shared layout, navigation, and UI
│       ├── pages/           # Dashboards and application screens
│       └── services/        # API and domain services
├── docs/                    # Current shared UI screenshots
├── kind/                    # Kubernetes manifests
├── .github/workflows/       # CI, image, security, and deployment workflows
├── docker-compose.yml       # Local frontend, API, and database services
├── .env.example             # Environment variable template
└── README.md
```

## Environment configuration

Create a local `.env` from the template and replace its placeholder values:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Docker Compose expects PostgreSQL connection settings, host port mappings, and JWT access and refresh secrets. For local Compose networking, use `POSTGRES_HOST=postgres` and `POSTGRES_PORT=5432`; the host-facing database port is controlled separately by `POSTGRES_HOST_PORT`. Set strong, unique values for both JWT secrets. Do not commit real credentials.

The template contains placeholders and should be completed before starting the services. The current Compose definition does not pass the seed script's initial admin variables into the PostgreSQL container; configure the database bootstrap values for your environment before expecting an initial Super Admin account to be created.

## Run locally with Docker Compose

### Prerequisites

- Git
- Docker Desktop or Docker Engine
- Docker Compose v2

### Start the application

```bash
git clone https://github.com/vaishnavipawardottech/simple_nodejs_app.git
cd simple_nodejs_app
cp .env.example .env
docker compose up -d
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`. Complete the environment values before bringing up the services.

Check service status:

```bash
docker compose ps
```

Follow service logs:

```bash
docker compose logs -f frontend
docker compose logs -f backend
```

Open the application:

- Frontend: <http://localhost:5173>
- Backend health check: <http://localhost:5000/health>

Stop the application:

```bash
docker compose down
```

To also delete the persisted local database volume:

```bash
docker compose down -v
```

PostgreSQL initialization scripts are mounted from `backend/init/postgres`. Database data is persisted in the `postgres_data` Docker volume.

## Run without Docker

The backend requires a reachable PostgreSQL database and the environment variables described above.

Start the backend:

```bash
cd backend
npm ci
npm start
```

In another terminal, start the frontend:

```bash
cd frontend
npm ci
npm run dev
```

The backend listens on port `5000` by default, and Vite serves the frontend on port `5173`.

## Tests and code quality

Run the frontend checks:

```bash
cd frontend
npm ci
npm run lint
npm run test
npm run build
```

Run the backend checks:

```bash
cd backend
npm ci
npm run lint
npm run test
```

## Multi-stage Docker builds

Both services use `Dockerfile.multistage`.

### Build stages

1. The builder stage installs dependencies and performs the frontend build where applicable.
2. The runtime stage contains the application runtime and the files needed to start the service.

This keeps build tooling out of the final runtime image and produces smaller deployment artifacts.

Build the images locally:

```bash
docker build -f frontend/Dockerfile.multistage \
  -t <DOCKER_USERNAME>/asset-tracker-frontend:latest frontend

docker build -f backend/Dockerfile.multistage \
  -t <DOCKER_USERNAME>/asset-tracker-backend:latest backend
```

Run the images with Compose by updating the image tags in `docker-compose.yml`, or use the checked-in Compose configuration to pull the published images.

## Docker Hub publishing

Log in to Docker Hub:

```bash
docker login
```

Push the images:

```bash
docker push <DOCKER_USERNAME>/asset-tracker-frontend:latest
docker push <DOCKER_USERNAME>/asset-tracker-backend:latest
```

The GitHub Actions Docker workflows publish images using the configured Docker Hub username:

```text
<DOCKER_USERNAME>/asset-tracker-frontend:<tag>
<DOCKER_USERNAME>/asset-tracker-backend:<tag>
```

Keep the image tags in `docker-compose.yml` and the Kubernetes deployment manifests synchronized with the tags published to Docker Hub.

## Kubernetes deployment

The `kind/` directory contains Kubernetes resources for:

- `asset-tracker-ns` namespace
- Frontend and backend deployments
- Frontend NodePort service
- Backend ClusterIP service
- PostgreSQL StatefulSet
- PostgreSQL service
- PersistentVolume and PersistentVolumeClaim configuration
- ConfigMap and Secret configuration
- PostgreSQL initialization ConfigMap
- Frontend HorizontalPodAutoscaler

The Kubernetes frontend service exposes NodePort `30001`. The backend is reachable inside the cluster through the `backend` service on port `5000`.

### Prerequisites

- A Kubernetes cluster such as kind, Minikube, Docker Desktop Kubernetes, or a managed cluster
- `kubectl` configured for the target cluster
- Access to the Docker Hub images referenced by the deployment manifests

### Apply the manifests

From the repository root:

```bash
kubectl apply -f kind/
```

Check the resources:

```bash
kubectl get all -n asset-tracker-ns
kubectl get pvc -n asset-tracker-ns
kubectl get hpa -n asset-tracker-ns
```

View logs:

```bash
kubectl logs deployment/backend-deployment -n asset-tracker-ns
kubectl logs deployment/frontend-deployment -n asset-tracker-ns
```

Access the frontend:

```bash
kubectl get service frontend -n asset-tracker-ns
```

For a local kind or Minikube cluster, use the cluster-specific NodePort access method. With Minikube:

```bash
minikube service frontend -n asset-tracker-ns
```

Before applying a new image version, update the `image` values in:

- `kind/03_frontend_deployment.yml`
- `kind/05_backend_deployment.yml`

Delete the Kubernetes resources:

```bash
kubectl delete namespace asset-tracker-ns
```

## GitHub Actions CI/CD

The repository contains reusable workflows for quality, security, image publishing, and deployment.

### Main workflows

| Workflow | Purpose |
| --- | --- |
| `ci.yml` | Runs reusable lint/test and Docker build workflows |
| `cicd.yml` | Runs lint/tests, builds and pushes images, then deploys |
| `devsecops-pipeline.yml` | Runs security scans before image publishing and deployment |
| `lint-and-test.yml` | Runs ESLint and Vitest for frontend and backend |
| `docker.yml` | Builds and pushes multi-stage images |
| `docker_push.yml` | Publishes Docker images after scanning |
| `deploy.yml` | Pulls images and starts the Compose application on a self-hosted runner |
| `dependency_scan.yml` | Scans project dependencies |
| `secrets-scanning.yml` | Scans for accidentally committed secrets |
| `sonar-scan.yml` | Runs static analysis |
| `trivy_scans.yml` | Scans container images |
| `dast.yml` | Runs dynamic application security testing |

The top-level workflows are currently configured for manual execution with `workflow_dispatch`. Push triggers can be enabled in the workflow files when desired.

### CI/CD sequence

```text
Checkout
  ↓
Install dependencies
  ↓
Lint and test frontend + backend
  ↓
Build and scan Docker images
  ↓
Push images to Docker Hub
  ↓
Deploy with Docker Compose
```

The DevSecOps workflow adds secret scanning, SAST, dependency scanning, container scanning, and DAST gates before deployment.

### Required GitHub configuration

Configure these repository values before running the publishing workflows:

| Type | Name | Purpose |
| --- | --- | --- |
| Variable | `DOCKER_USERNAME` | Docker Hub username |
| Secret | `DOCKER_TOKEN` | Docker Hub access token |
| Secret | `POSTGRES_DB` | Deployment database name |
| Secret | `POSTGRES_USER` | Deployment database user |
| Secret | `POSTGRES_PASSWORD` | Deployment database password |

The deployment workflow uses a self-hosted runner with Docker and Docker Compose installed. It checks out the repository, creates `.env`, pulls the published images, and starts the services.

## Security notes

- Never commit `.env` files containing real credentials.
- Use strong, unique JWT access and refresh secrets.
- Use a Docker Hub access token instead of a Docker Hub password.
- Restrict PostgreSQL exposure in production; the published Compose file exposes it for local development.
- Store Kubernetes secrets in a managed secret solution or a sealed/external secret workflow for production.
- Review image tags and scan results before deployment.

## Troubleshooting

### Frontend loads but API calls fail

Check that the backend is running and that the frontend proxy target points to the backend service:

```bash
docker compose ps
docker compose logs backend
curl http://localhost:5000/health
```

When running in Compose, containers must use the service name `backend` to reach the backendâ€”not `localhost`.

### Database connection errors

Check PostgreSQL health and the backend environment:

```bash
docker compose ps
docker compose logs postgres
docker compose logs backend
```

Inside Compose, the backend should use `DB_HOST=postgres` and `DB_PORT=5432`.

### Kubernetes pods are not ready

Inspect pod events and container logs:

```bash
kubectl get pods -n asset-tracker-ns
kubectl describe pod <pod-name> -n asset-tracker-ns
kubectl logs <pod-name> -n asset-tracker-ns
```

Verify that the referenced Docker Hub image tags exist and that the ConfigMap and Secret were applied.

---

<p align="center">
        <b>Learn. Apply. Build.</b>
</p>
