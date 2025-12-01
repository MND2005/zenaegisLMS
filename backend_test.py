import requests
import sys
from datetime import datetime
import json

class ZenAegisLMSTester:
    def __init__(self, base_url="http://localhost:8001"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            status = "✅ PASSED"
        else:
            status = "❌ FAILED"
        
        result = f"{status} - {name}"
        if details:
            result += f" - {details}"
        
        print(result)
        self.test_results.append({
            "name": name,
            "success": success,
            "details": details
        })
        return success

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        default_headers = {'Content-Type': 'application/json'}
        
        if headers:
            default_headers.update(headers)
        
        if self.token:
            default_headers['Authorization'] = f'Bearer {self.token}'

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=default_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=default_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=default_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=default_headers, timeout=10)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if success:
                try:
                    response_data = response.json()
                    details += f", Response: {json.dumps(response_data, indent=2)[:200]}..."
                except:
                    details += f", Response: {response.text[:100]}..."
            else:
                details += f" (Expected {expected_status})"
                try:
                    error_data = response.json()
                    details += f", Error: {error_data}"
                except:
                    details += f", Error: {response.text[:100]}"

            return self.log_test(name, success, details), response

        except Exception as e:
            error_msg = f"Exception: {str(e)}"
            return self.log_test(name, False, error_msg), None

    def test_health_check(self):
        """Test basic health check endpoint"""
        success, response = self.run_test(
            "Health Check",
            "GET",
            "api/",
            200
        )
        return success

    def test_unauthenticated_endpoints(self):
        """Test endpoints that don't require authentication"""
        print("\n📋 Testing Unauthenticated Endpoints...")
        
        # Test get all courses (should work without auth)
        success1, _ = self.run_test(
            "Get All Courses (No Auth)",
            "GET",
            "api/courses",
            200
        )
        
        return success1

    def test_authenticated_endpoints_without_token(self):
        """Test that protected endpoints return 401 without token"""
        print("\n🔒 Testing Protected Endpoints Without Token...")
        
        # Test get user profile (should fail without auth)
        success1, _ = self.run_test(
            "Get User Profile (No Token)",
            "GET",
            "api/auth/me",
            401
        )
        
        # Test create course (should fail without auth)
        success2, _ = self.run_test(
            "Create Course (No Token)",
            "POST",
            "api/courses",
            401,
            data={
                "title": "Test Course",
                "description": "Test Description",
                "thumbnail": "test.jpg",
                "price": 50.0,
                "teacherName": "Test Teacher"
            }
        )
        
        return success1 and success2

    def test_cors_headers(self):
        """Test CORS configuration"""
        print("\n🌐 Testing CORS Headers...")
        
        try:
            # Make an OPTIONS request to check CORS
            url = f"{self.base_url}/api/"
            response = requests.options(url, timeout=10)
            
            cors_headers = {
                'Access-Control-Allow-Origin': response.headers.get('Access-Control-Allow-Origin'),
                'Access-Control-Allow-Methods': response.headers.get('Access-Control-Allow-Methods'),
                'Access-Control-Allow-Headers': response.headers.get('Access-Control-Allow-Headers')
            }
            
            success = response.status_code in [200, 204]
            details = f"CORS Headers: {cors_headers}"
            
            return self.log_test("CORS Configuration", success, details)
            
        except Exception as e:
            return self.log_test("CORS Configuration", False, f"Exception: {str(e)}")

    def print_summary(self):
        """Print test summary"""
        print(f"\n" + "="*60)
        print(f"📊 TEST SUMMARY")
        print(f"="*60)
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Tests Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%" if self.tests_run > 0 else "No tests run")
        
        if self.tests_passed < self.tests_run:
            print(f"\n❌ FAILED TESTS:")
            for result in self.test_results:
                if not result['success']:
                    print(f"   - {result['name']}: {result['details']}")
        
        print(f"\n" + "="*60)

def main():
    """Main test execution"""
    print("🚀 Starting ZenAegis LMS Backend Tests...")
    print("="*60)
    
    tester = ZenAegisLMSTester()
    
    # Run basic tests that don't require authentication
    print("\n🏥 BASIC HEALTH CHECKS")
    tester.test_health_check()
    
    print("\n🔓 UNAUTHENTICATED ENDPOINT TESTS")
    tester.test_unauthenticated_endpoints()
    
    print("\n🔒 AUTHENTICATION TESTS")
    tester.test_authenticated_endpoints_without_token()
    
    print("\n🌐 CORS TESTS")
    tester.test_cors_headers()
    
    # Print final summary
    tester.print_summary()
    
    # Return appropriate exit code
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())