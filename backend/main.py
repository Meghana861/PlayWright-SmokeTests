"""
FastAPI Backend for Test Dashboard POC

This backend service provides APIs for:
- Running Playwright tests
- Real-time test progress updates via WebSocket
- Serving test results, screenshots, and logs
- Dashboard frontend support

Tech Stack:
- FastAPI (async web framework)
- WebSocket (real-time communication)
- Playwright (test automation)
- pytest (test runner)
"""

import asyncio
import json
import logging
import os
import subprocess
import time
from contextlib import asynccontextmanager
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Optional

import aiofiles
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - [%(name)s] - %(message)s',
    datefmt='%Y-%m-%d %H:%M:%S'
)
logger = logging.getLogger(__name__)

# Use FastAPI lifespan event handler (replaces deprecated @app.on_event)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup actions
    logger.info("Test Dashboard API starting up...")
    logger.info(f"Tests directory: {TESTS_DIR}")
    logger.info(f"Results directory: {RESULTS_DIR}")
    yield
    # Shutdown actions
    logger.info("Test Dashboard API shutting down...")

# Initialize FastAPI app with lifespan
app = FastAPI(
    title="Test Dashboard API",
    description="Backend API for Playwright Test Dashboard",
    version="1.0.0",
    lifespan=lifespan
)

# Enable CORS for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001", "http://localhost:8080"],  # React dev server and new backend port
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Data models
class WebsiteCredentials(BaseModel):
    username: Optional[str] = None
    password: Optional[str] = None
    sso_username: Optional[str] = None  # Added SSO username
    sso_password: Optional[str] = None  # Added SSO password
    api_key: Optional[str] = None
    additional_headers: Optional[Dict[str, str]] = None

class BICTestConfig(BaseModel):
    website_url: str
    credentials: Optional[WebsiteCredentials] = None
    test_types: List[str] = ["login", "navigation", "performance", "accessibility", "security", "responsive"]
    timeout: int = 30000  # milliseconds
    browser: str = "chromium"  # chromium, firefox, webkit
    headless: bool = True

class TestRunRequest(BaseModel):
    config: BICTestConfig
    run_name: Optional[str] = None

class TestRun(BaseModel):
    id: str
    name: str
    status: str  # "running", "passed", "failed", "skipped"
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    duration: Optional[float] = None
    error_message: Optional[str] = None
    screenshot_path: Optional[str] = None
    video_path: Optional[str] = None

class TestSuite(BaseModel):
    id: str
    name: str
    status: str  # "running", "completed", "failed"
    start_time: datetime
    end_time: Optional[datetime] = None
    total_tests: int
    passed_tests: int
    failed_tests: int
    skipped_tests: int
    tests: List[TestRun]
    config: Optional[BICTestConfig] = None

# Global state management
active_test_runs: Dict[str, TestSuite] = {}
websocket_connections: List[WebSocket] = []

# Paths
BASE_DIR = Path(__file__).parent
TESTS_DIR = BASE_DIR / "tests"
RESULTS_DIR = BASE_DIR / "test-results"
LOGS_DIR = BASE_DIR / "logs"
SCREENSHOTS_DIR = RESULTS_DIR / "screenshots"

# Ensure directories exist
for directory in [RESULTS_DIR, LOGS_DIR, SCREENSHOTS_DIR]:
    directory.mkdir(parents=True, exist_ok=True)

# WebSocket Connection Manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        logger.info(f"WebSocket connected. Total connections: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        logger.info(f"WebSocket disconnected. Total connections: {len(self.active_connections)}")

    async def send_personal_message(self, message: str, websocket: WebSocket):
        try:
            await websocket.send_text(message)
        except Exception as e:
            logger.error(f"Error sending personal message: {e}")

    async def broadcast(self, message: str):
        disconnected = []
        for connection in self.active_connections:
            try:
                await connection.send_text(message)
            except Exception as e:
                logger.error(f"Error broadcasting to connection: {e}")
                disconnected.append(connection)
        
        # Remove disconnected connections
        for conn in disconnected:
            self.disconnect(conn)

manager = ConnectionManager()

# API Endpoints

@app.get("/")
async def root():
    """Health check endpoint"""
    return {"message": "Test Dashboard API is running", "timestamp": datetime.now()}

@app.get("/api/test-runs")
async def get_test_runs():
    """Get all test runs"""
    return {"test_runs": list(active_test_runs.values())}

@app.get("/api/test-runs/{run_id}")
async def get_test_run(run_id: str):
    """Get specific test run by ID"""
    if run_id not in active_test_runs:
        raise HTTPException(status_code=404, detail="Test run not found")
    return active_test_runs[run_id]

@app.post("/api/test-runs/start")
async def start_test_run(request: TestRunRequest):
    """Start a new test run with website configuration"""
    run_id = f"run_{int(time.time())}"
    
    # Create new test suite with configuration
    test_suite = TestSuite(
        id=run_id,
        name=request.run_name or f"BIC Test - {request.config.website_url}",
        status="running",
        start_time=datetime.now(),
        total_tests=5,  # Updated to 5 tests
        passed_tests=0,
        failed_tests=0,
        skipped_tests=0,
        tests=[],
        config=request.config
    )
    
    active_test_runs[run_id] = test_suite
    
    # Broadcast to all connected clients
    await manager.broadcast(json.dumps({
        "type": "test_run_started",
        "data": test_suite.model_dump_json()
    }))
    
    # Start tests in background with configuration
    asyncio.create_task(run_pytest_tests(run_id, request.config))
    
    return {"run_id": run_id, "status": "started", "config": request.config.model_dump()}

@app.get("/api/screenshots/{filename}")
async def get_screenshot(filename: str):
    """Serve screenshot files"""
    # Check both main screenshots directory and run-specific directories
    file_path = SCREENSHOTS_DIR / filename
    if file_path.exists():
        return FileResponse(file_path)
    
    # Check in run directories
    for run_dir in RESULTS_DIR.glob("run_*"):
        potential_path = run_dir / filename
        if potential_path.exists():
            return FileResponse(potential_path)
    
    raise HTTPException(status_code=404, detail="Screenshot not found")

@app.get("/api/test-runs/{run_id}/screenshots")
async def get_run_screenshots(run_id: str):
    """Get all screenshots for a specific test run"""
    run_dir = RESULTS_DIR / f"run_{run_id}"
    if not run_dir.exists():
        return {"screenshots": []}
    
    screenshots = []
    for screenshot_file in run_dir.glob("*.png"):
        screenshots.append({
            "filename": screenshot_file.name,
            "path": f"/api/screenshots/{screenshot_file.name}",
            "size": screenshot_file.stat().st_size,
            "created": screenshot_file.stat().st_mtime
        })
    
    # Sort by creation time
    screenshots.sort(key=lambda x: x["created"])
    return {"screenshots": screenshots}

@app.get("/api/logs/{filename}")
async def get_log_file(filename: str):
    """Serve log files"""
    file_path = LOGS_DIR / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Log file not found")
    
    async with aiofiles.open(file_path, 'r') as f:
        content = await f.read()
    
    return {"filename": filename, "content": content}

@app.get("/api/logs")
async def list_log_files():
    """List available log files"""
    if not LOGS_DIR.exists():
        return {"files": []}
    
    files = [f.name for f in LOGS_DIR.iterdir() if f.is_file()]
    return {"files": files}

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """WebSocket endpoint for real-time updates"""
    await manager.connect(websocket)
    try:
        while True:
            # Keep connection alive and listen for client messages
            data = await websocket.receive_text()
            logger.info(f"Received WebSocket message: {data}")
            
            # Echo back or handle specific commands
            if data == "ping":
                await manager.send_personal_message("pong", websocket)
    except WebSocketDisconnect:
        manager.disconnect(websocket)

# Background test execution
async def run_pytest_tests(run_id: str, config: BICTestConfig):
    """Run pytest tests in background and update progress"""
    logger.info(f"Starting pytest execution for run {run_id} with URL: {config.website_url}")
    
    try:
        # Get test suite
        test_suite = active_test_runs[run_id]
        
        # Define test names for website BIC checks
        test_names = [
            "test_url_accessibility_and_structure",
            "test_content_and_login_elements", 
            "test_login_error_handling",
            "test_authentication_happy_path",
            "test_sso_login_functionality"
        ]
        
        # Prepare environment variables for tests with proper paths
        test_env = os.environ.copy()
        
        # Enhanced credential handling with robust debugging
        print(f"\n🔍 DEBUGGING CREDENTIALS:")
        print(f"📋 Raw config.credentials received: {config.credentials}")
        print(f"📋 Type of config.credentials: {type(config.credentials)}")
        
        username = ""
        password = ""
        sso_username = ""
        sso_password = ""
        
        try:
            if config.credentials:
                print(f"📋 Processing credentials object...")
                username = str(config.credentials.username or "").strip()
                password = str(config.credentials.password or "").strip()
                sso_username = str(config.credentials.sso_username or "").strip()
                sso_password = str(config.credentials.sso_password or "").strip()
                
                print(f"📋 Raw username from object: '{config.credentials.username}'")
                print(f"📋 Raw password from object: {'<HIDDEN>' if config.credentials.password else 'None'}")
                print(f"📋 Raw sso_username from object: '{config.credentials.sso_username}'")
                print(f"📋 Raw sso_password from object: {'<HIDDEN>' if config.credentials.sso_password else 'None'}")
                
            else:
                print(f"❌ config.credentials is None or empty!")
                
        except Exception as e:
            print(f"❌ Error extracting credentials: {e}")
            
        print(f"📋 Processed username: '{username}' (length: {len(username)})")
        print(f"📋 Processed password: {'PROVIDED' if password else 'NOT PROVIDED'} (length: {len(password)})")
        print(f"📋 Processed sso_username: '{sso_username}' (length: {len(sso_username)})")
        print(f"📋 Processed sso_password: {'PROVIDED' if sso_password else 'NOT PROVIDED'} (length: {len(sso_password)})")
        print(f"🔍 END CREDENTIALS DEBUG\n")
        
        test_env.update({
            "WEBSITE_URL": config.website_url,
            "TEST_USERNAME": username,
            "TEST_PASSWORD": password,
            "SSO_USERNAME": sso_username,
            "SSO_PASSWORD": sso_password,
            "TEST_TIMEOUT": str(config.timeout),
            "TEST_BROWSER": config.browser,
            "TEST_HEADLESS": str(config.headless).lower(),
            "PYTHONPATH": str(BASE_DIR),  # Ensure Python can find modules
            "PYTHONIOENCODING": "utf-8"  # Handle encoding issues
        })
        
        # Log credentials for debugging (mask password)
        print(f"\n🔍 ENVIRONMENT VARIABLES DEBUG:")
        logger.info(f"📋 Received config.credentials: {config.credentials}")
        logger.info(f"📋 Extracted username: '{username}'")
        logger.info(f"📋 Extracted sso_username: '{sso_username}'")
        logger.info(f"📋 Has regular credentials: {bool(username and password)}")
        logger.info(f"📋 Has SSO credentials: {bool(sso_username and sso_password)}")
        
        # Debug environment variables being set
        print(f"📋 Setting TEST_USERNAME: '{username}'")
        print(f"📋 Setting TEST_PASSWORD: {'HIDDEN' if password else 'EMPTY'}")
        print(f"📋 Setting SSO_USERNAME: '{sso_username}'")
        print(f"📋 Setting SSO_PASSWORD: {'HIDDEN' if sso_password else 'EMPTY'}")
        
        logger.info(f"📋 Environment SSO_USERNAME: '{test_env.get('SSO_USERNAME', 'NOT_SET')}'")
        logger.info(f"📋 Environment SSO_PASSWORD: {'SET' if test_env.get('SSO_PASSWORD') else 'NOT_SET'}")
        logger.info(f"📋 Environment TEST_USERNAME: '{test_env.get('TEST_USERNAME', 'NOT_SET')}'")
        logger.info(f"📋 Environment TEST_PASSWORD: {'SET' if test_env.get('TEST_PASSWORD') else 'NOT_SET'}")
        
        # Final verification of what will be passed to tests
        print(f"📋 Final TEST_USERNAME env var: '{test_env.get('TEST_USERNAME', 'NOT_SET')}'")
        print(f"📋 Final TEST_PASSWORD env var: {'SET' if test_env.get('TEST_PASSWORD') else 'NOT_SET'}")
        print(f"📋 Final SSO_USERNAME env var: '{test_env.get('SSO_USERNAME', 'NOT_SET')}'")
        print(f"📋 Final SSO_PASSWORD env var: {'SET' if test_env.get('SSO_PASSWORD') else 'NOT_SET'}")
        print(f"🔍 END ENVIRONMENT DEBUG\n")
        
        # Get the current Python executable to ensure we use the same environment
        import sys
        python_executable = sys.executable
        
        # Run actual pytest command - run all tests together for better compatibility
        cmd = [
            python_executable, "-m", "pytest", 
            "tests/smoke/test_build_integrity_simple.py",
            "-v", "--tb=short",
            f"--html=test-results/report_{run_id}.html", "--self-contained-html",
            f"--json-report-file=test-results/report_{run_id}.json"
        ]
        
        logger.info(f"🚀 Starting pytest execution: {' '.join(cmd)}")
        logger.info(f"📋 Python executable: {python_executable}")
        logger.info(f"📋 Working directory: {BASE_DIR}")
        logger.info(f"📋 Environment WEBSITE_URL: {test_env.get('WEBSITE_URL')}")
        
        # Create test run directory for screenshots and ensure base directories exist
        test_run_dir = RESULTS_DIR / f"run_{run_id}"
        test_run_dir.mkdir(parents=True, exist_ok=True)
        
        # Ensure test-results directory exists for HTML reports
        RESULTS_DIR.mkdir(parents=True, exist_ok=True)
        
        # Update environment to save screenshots in run-specific directory
        test_env["PYTEST_SCREENSHOTS_DIR"] = str(test_run_dir)
        
        # Initialize all test runs as pending first
        test_suite.tests.clear()  # Clear the pre-created tests
        for i, test_name in enumerate(test_names):
            test_run = TestRun(
                id=f"{run_id}_{test_name}",
                name=test_name.replace("test_", "").replace("_", " ").title(),
                status="pending"
            )
            test_suite.tests.append(test_run)
        
        # Mark first test as running
        if test_suite.tests:
            test_suite.tests[0].status = "running"
        
        # Broadcast initial state
        await manager.broadcast(json.dumps({
            "type": "test_progress", 
            "data": test_suite.model_dump_json()
        }))
        
        # Run the complete test suite
        logger.info(f"📋 Running complete test suite...")
        
        try:
            # Run all tests together with better error handling
            logger.info(f"📋 Executing pytest command in: {BASE_DIR}")
            logger.info(f"📋 Environment WEBSITE_URL: {test_env.get('WEBSITE_URL')}")
            
            # Use run_in_executor to avoid Windows asyncio subprocess issues
            import subprocess
            import asyncio
            
            def run_subprocess():
                """Run subprocess in a thread to avoid Windows asyncio issues"""
                try:
                    result = subprocess.run(
                        cmd,
                        stdout=subprocess.PIPE,
                        stderr=subprocess.PIPE,
                        env=test_env,
                        cwd=str(BASE_DIR),
                        text=True,
                        timeout=120  # 2 minute timeout
                    )
                    return result
                except subprocess.TimeoutExpired:
                    logger.error("⏰ Test execution timed out after 2 minutes")
                    return subprocess.CompletedProcess(cmd, 1, "", "Test execution timed out")
                except Exception as e:
                    logger.error(f"🔥 Subprocess execution error: {e}")
                    return subprocess.CompletedProcess(cmd, 1, "", str(e))
            
            # Run in thread pool to avoid asyncio subprocess issues on Windows
            loop = asyncio.get_event_loop()
            result = await loop.run_in_executor(None, run_subprocess)
            
            test_output = result.stdout
            error_output = result.stderr
            return_code = result.returncode
            
            # Log outputs for debugging
            logger.info(f"📄 Test execution completed with exit code: {return_code}")
            
            if return_code != 0:
                logger.error(f"📄 STDERR output:")
                logger.error(error_output)
                logger.error(f"📄 STDOUT output:")
                logger.error(test_output)
            
            # Parse output for individual test results
            lines = test_output.split('\n')
            current_test_index = 0
            
            for line in lines:
                # Look for test execution lines with better parsing
                if "test_build_integrity_simple.py::" in line:
                    # Check if the next few lines contain PASSED, FAILED, or ERROR
                    next_lines = lines[lines.index(line):lines.index(line)+3] if lines.index(line)+3 < len(lines) else lines[lines.index(line):]
                    test_status_found = False
                    
                    for next_line in next_lines:
                        if "PASSED" in next_line and "[" in next_line and "%" in next_line:
                            status = "passed"
                            test_suite.passed_tests += 1
                            logger.info(f"✓ Test {current_test_index + 1}: PASSED - {line.strip()}")
                            test_status_found = True
                            break
                        elif "FAILED" in next_line and "[" in next_line and "%" in next_line:
                            status = "failed"
                            test_suite.failed_tests += 1
                            logger.error(f"✗ Test {current_test_index + 1}: FAILED - {line.strip()}")
                            test_status_found = True
                            break
                        elif "ERROR" in next_line and "[" in next_line and "%" in next_line:
                            status = "failed"
                            test_suite.failed_tests += 1
                            logger.error(f"✗ Test {current_test_index + 1}: ERROR - {line.strip()}")
                            test_status_found = True
                            break
                    
                    if not test_status_found:
                        continue  # Skip lines that don't have clear PASSED/FAILED/ERROR status
                    
                    # Update corresponding test
                    if current_test_index < len(test_suite.tests):
                        test_run = test_suite.tests[current_test_index]
                        test_run.status = status
                        test_run.start_time = datetime.now()
                        test_run.end_time = datetime.now()
                        test_run.duration = 2.0  # Approximate since we can't get individual timings
                        
                        if status == "failed":
                            test_run.error_message = "Test failed - check logs for details"
                        
                        # Look for screenshots for this test
                        test_screenshots = []
                        screenshot_pattern = f"step_*_{test_run.name.lower().replace(' ', '_')}_*.png"
                        for screenshot_file in test_run_dir.glob("step_*.png"):
                            test_screenshots.append({
                                "filename": screenshot_file.name,
                                "path": f"/api/screenshots/{screenshot_file.name}",
                                "size": screenshot_file.stat().st_size,
                                "created": screenshot_file.stat().st_mtime
                            })
                        
                        # Add screenshot info to test run (take the first one as main screenshot)
                        if test_screenshots:
                            test_run.screenshot_path = test_screenshots[0]["path"]
                            logger.info(f"📸 Found {len(test_screenshots)} screenshots for test {test_run.name}")
                        
                        # Broadcast test update
                        await manager.broadcast(json.dumps({
                            "type": "test_updated",
                            "data": {
                                "run_id": run_id,
                                "test": test_run.model_dump(),
                                "progress": {
                                    "total": test_suite.total_tests,
                                    "completed": current_test_index + 1,
                                    "passed": test_suite.passed_tests,
                                    "failed": test_suite.failed_tests
                                }
                            }
                        }))
                        
                        current_test_index += 1
                        
                        # Mark next test as running if there is one
                        if current_test_index < len(test_suite.tests):
                            test_suite.tests[current_test_index].status = "running"
                            await manager.broadcast(json.dumps({
                                "type": "test_started",
                                "data": {
                                    "run_id": run_id,
                                    "test": test_suite.tests[current_test_index].model_dump()
                                }
                            }))
            
            # If no individual test results were parsed but exit code is 0, mark all as passed
            if return_code == 0 and current_test_index == 0:
                logger.info("📋 Test suite passed but no individual results parsed - marking all as passed")
                for test_run in test_suite.tests:
                    test_run.status = "passed"
                    test_run.start_time = datetime.now()
                    test_run.end_time = datetime.now()
                    test_run.duration = 2.0
                    test_suite.passed_tests += 1
                    
                    # Broadcast test update
                    await manager.broadcast(json.dumps({
                        "type": "test_completed",
                        "data": {
                            "run_id": run_id,
                            "test": test_run.model_dump_json()
                        }
                    }))
            elif return_code != 0 and current_test_index == 0:
                logger.error("📋 Test suite failed and no individual results parsed - marking all as failed")
                error_message = f"Test execution failed: {error_output if error_output else 'Unknown error'}"
                for test_run in test_suite.tests:
                    test_run.status = "failed"
                    test_run.error_message = error_message
                    test_run.start_time = datetime.now()
                    test_run.end_time = datetime.now()
                    test_run.duration = 0.1
                    test_suite.failed_tests += 1
                    
                    # Broadcast test update
                    await manager.broadcast(json.dumps({
                        "type": "test_completed",
                        "data": {
                            "run_id": run_id,
                            "test": test_run.model_dump_json()
                        }
                    }))
            
            # Show relevant output lines for debugging
            for line in lines:
                if any(keyword in line for keyword in ['PASSED', 'FAILED', 'ERROR', 'Starting URL', 'SUCCESS', 'CHECK', 'INFO', '=====']):
                    logger.info(f"   {line}")
                    
        except Exception as e:
            logger.error(f"💥 Error running test suite: {e}")
            logger.error(f"💥 Error type: {type(e).__name__}")
            import traceback
            logger.error(f"💥 Traceback: {traceback.format_exc()}")
            
            # Mark all tests as failed
            for test_run in test_suite.tests:
                test_run.status = "failed"
                test_run.error_message = f"Test execution error: {str(e)}"
                test_run.start_time = datetime.now()
                test_run.end_time = datetime.now()
                test_run.duration = 0.1
                test_suite.failed_tests += 1
                
                # Broadcast test update
                await manager.broadcast(json.dumps({
                    "type": "test_completed",
                    "data": {
                        "run_id": run_id,
                        "test": test_run.model_dump_json()
                    }
                }))
        
        # Complete test suite
        test_suite.status = "completed" if test_suite.failed_tests == 0 else "failed"
        test_suite.end_time = datetime.now()
        
        # Broadcast suite completed
        await manager.broadcast(json.dumps({
            "type": "test_suite_completed",
            "data": test_suite.model_dump_json()
        }))
        
        logger.info(f"✅ Test execution completed for run {run_id}: {test_suite.passed_tests} passed, {test_suite.failed_tests} failed")
        
    except Exception as e:
        logger.error(f"Error running tests for {run_id}: {e}")
        
        # Mark as failed
        if run_id in active_test_runs:
            active_test_runs[run_id].status = "failed"
            await manager.broadcast(json.dumps({
                "type": "test_suite_failed",
                "data": {
                    "run_id": run_id,
                    "error": str(e)
                }
            }))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8080,  # Changed to port 8080 to match frontend expectations
        reload=True,
        log_level="info"
    )