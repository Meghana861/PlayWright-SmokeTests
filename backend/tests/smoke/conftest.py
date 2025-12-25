"""
Pytest configuration and fixtures for smoke tests.

This conftest.py provides shared fixtures for the smoke test suite,
including test metadata for logging purposes.
"""

import pytest
import logging
import asyncio
from playwright.async_api import async_playwright


@pytest.fixture
def test_info(request):
    """
    Fixture that provides test metadata including the test name.
    
    This fixture allows tests to access their own metadata for logging
    and reporting purposes.
    
    Args:
        request: pytest's built-in request fixture
        
    Returns:
        An object with test metadata including the test name
    """
    class TestInfo:
        def __init__(self, name):
            self.title = name
            self.name = name
    
    return TestInfo(request.node.name)


@pytest.fixture(scope="session")
async def browser():
    """
    Custom browser fixture to handle event loop issues.
    """
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        yield browser
        await browser.close()


@pytest.fixture
async def page(browser):
    """
    Custom page fixture that creates a new page for each test.
    """
    context = await browser.new_context()
    page = await context.new_page()
    yield page
    await context.close()


@pytest.fixture(scope="session", autouse=True)
def configure_logging():
    """
    Configure logging for the test suite.
    
    Sets up logging format and level for all tests.
    """
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s - %(levelname)s - [%(name)s] - %(message)s',
        datefmt='%Y-%m-%d %H:%M:%S'
    )
    
    logger = logging.getLogger(__name__)
    logger.info("=" * 80)
    logger.info("Starting Build Integrity Smoke Test Suite")
    logger.info("=" * 80)
    
    yield
    
    logger.info("=" * 80)
    logger.info("Build Integrity Smoke Test Suite Completed")
    logger.info("=" * 80)
