import requests
import sys
import json
from datetime import datetime

class PopOfertaAPITester:
    def __init__(self, base_url="https://popcenter-market.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.admin_token = None
        self.vendedor_token = None
        self.cliente_token = None
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
        
        result = {
            "test": name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        }
        self.test_results.append(result)
        
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} - {name}: {details}")

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if headers:
            test_headers.update(headers)
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if not success:
                details += f" (Expected: {expected_status})"
                try:
                    error_data = response.json()
                    details += f" - {error_data.get('detail', 'Unknown error')}"
                except:
                    details += f" - {response.text[:100]}"
            
            self.log_test(name, success, details)
            
            return success, response.json() if success and response.content else {}

        except Exception as e:
            self.log_test(name, False, f"Error: {str(e)}")
            return False, {}

    def test_health_check(self):
        """Test basic health endpoints"""
        print("\n🔍 Testing Health Endpoints...")
        self.run_test("Health Check", "GET", "", 200)
        self.run_test("API Root", "GET", "", 200)

    def test_admin_login(self):
        """Test admin login with default credentials"""
        print("\n🔍 Testing Admin Login...")
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"cpf": "05823014082", "senha": "231592", "lembrar": False}
        )
        if success and 'token' in response:
            self.admin_token = response['token']
            self.token = self.admin_token
            return True
        return False

    def test_cliente_registration(self):
        """Test cliente registration"""
        print("\n🔍 Testing Cliente Registration...")
        test_cpf = f"12345678{datetime.now().strftime('%H%M')}"
        success, response = self.run_test(
            "Cliente Registration",
            "POST",
            "auth/register/cliente",
            200,
            data={
                "nome": "Cliente Teste",
                "cpf": test_cpf,
                "senha": "senha123",
                "whatsapp": "11999999999"
            }
        )
        if success and 'token' in response:
            self.cliente_token = response['token']
            return True
        return False

    def test_vendedor_registration(self):
        """Test vendedor registration"""
        print("\n🔍 Testing Vendedor Registration...")
        test_cpf = f"98765432{datetime.now().strftime('%H%M')}"
        test_banca = f"T-{datetime.now().strftime('%H%M')}"
        success, response = self.run_test(
            "Vendedor Registration",
            "POST",
            "auth/register/vendedor",
            200,
            data={
                "nome": "Vendedor Teste",
                "numero_banca": test_banca,
                "cpf": test_cpf,
                "senha": "senha123",
                "whatsapp": "11888888888"
            }
        )
        if success and 'token' in response:
            self.vendedor_token = response['token']
            return True
        return False

    def test_admin_dashboard(self):
        """Test admin dashboard"""
        print("\n🔍 Testing Admin Dashboard...")
        if not self.admin_token:
            self.log_test("Admin Dashboard", False, "No admin token available")
            return False
        
        self.token = self.admin_token
        success, response = self.run_test(
            "Admin Dashboard Stats",
            "GET",
            "admin/dashboard",
            200
        )
        
        if success:
            required_fields = ['total_users', 'total_clientes', 'total_vendedores', 'total_admins']
            for field in required_fields:
                if field not in response:
                    self.log_test(f"Dashboard Field {field}", False, "Missing field")
                else:
                    self.log_test(f"Dashboard Field {field}", True, f"Value: {response[field]}")
        
        return success

    def test_product_creation(self):
        """Test product creation by vendedor"""
        print("\n🔍 Testing Product Creation...")
        if not self.vendedor_token:
            self.log_test("Product Creation", False, "No vendedor token available")
            return False
        
        self.token = self.vendedor_token
        success, response = self.run_test(
            "Create Product",
            "POST",
            "products",
            200,
            data={
                "nome": "Produto Teste",
                "descricao": "Descrição do produto teste",
                "preco": 29.99,
                "estoque": 10,
                "categoria": "Teste",
                "promocao": False
            }
        )
        
        if success and 'id' in response:
            self.product_id = response['id']
            return True
        return False

    def test_product_listing(self):
        """Test product listing"""
        print("\n🔍 Testing Product Listing...")
        # Test without authentication (visitor mode)
        self.token = None
        success, response = self.run_test(
            "List Products (Visitor)",
            "GET",
            "products",
            200
        )
        
        if success and 'products' in response:
            self.log_test("Products Response Structure", True, f"Found {len(response['products'])} products")
        
        return success

    def test_favorites_system(self):
        """Test favorites system"""
        print("\n🔍 Testing Favorites System...")
        if not self.cliente_token or not hasattr(self, 'product_id'):
            self.log_test("Favorites Test", False, "Missing cliente token or product ID")
            return False
        
        self.token = self.cliente_token
        
        # Add to favorites
        success, response = self.run_test(
            "Add to Favorites",
            "POST",
            f"favorites/{self.product_id}",
            200
        )
        
        if success:
            # Get favorites list
            success2, response2 = self.run_test(
                "Get Favorites List",
                "GET",
                "favorites",
                200
            )
            return success2
        
        return success

    def test_chat_system(self):
        """Test chat/messaging system"""
        print("\n🔍 Testing Chat System...")
        if not self.cliente_token or not hasattr(self, 'product_id'):
            self.log_test("Chat Test", False, "Missing cliente token or product ID")
            return False
        
        self.token = self.cliente_token
        
        # Get conversations (should be empty initially)
        success, response = self.run_test(
            "Get Conversations",
            "GET",
            "messages",
            200
        )
        
        return success

    def test_notifications_system(self):
        """Test notifications system"""
        print("\n🔍 Testing Notifications System...")
        if not self.cliente_token:
            self.log_test("Notifications Test", False, "Missing cliente token")
            return False
        
        self.token = self.cliente_token
        
        success, response = self.run_test(
            "Get Notifications",
            "GET",
            "notifications",
            200
        )
        
        if success and 'notifications' in response:
            self.log_test("Notifications Structure", True, f"Found {len(response['notifications'])} notifications")
        
        return success

    def test_banners_system(self):
        """Test banners system"""
        print("\n🔍 Testing Banners System...")
        
        # Test public banner access
        self.token = None
        success, response = self.run_test(
            "Get Public Banners",
            "GET",
            "banners",
            200
        )
        
        return success

    def test_user_management(self):
        """Test admin user management"""
        print("\n🔍 Testing User Management...")
        if not self.admin_token:
            self.log_test("User Management", False, "No admin token available")
            return False
        
        self.token = self.admin_token
        
        # Get all users
        success, response = self.run_test(
            "Get All Users",
            "GET",
            "admin/users",
            200
        )
        
        if success and isinstance(response, list):
            self.log_test("Users List Structure", True, f"Found {len(response)} users")
        
        return success

    def run_all_tests(self):
        """Run all tests in sequence"""
        print("🚀 Starting PopOferta API Tests...")
        print(f"Testing against: {self.base_url}")
        
        # Basic health checks
        self.test_health_check()
        
        # Authentication tests
        admin_login_success = self.test_admin_login()
        cliente_reg_success = self.test_cliente_registration()
        vendedor_reg_success = self.test_vendedor_registration()
        
        # Feature tests (only if auth works)
        if admin_login_success:
            self.test_admin_dashboard()
            self.test_user_management()
        
        if vendedor_reg_success:
            self.test_product_creation()
        
        # Public features
        self.test_product_listing()
        self.test_banners_system()
        
        # Cliente features
        if cliente_reg_success:
            self.test_favorites_system()
            self.test_chat_system()
            self.test_notifications_system()
        
        # Print summary
        print(f"\n📊 Test Summary:")
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        return self.tests_passed == self.tests_run

def main():
    tester = PopOfertaAPITester()
    success = tester.run_all_tests()
    
    # Save detailed results
    with open('/app/test_reports/backend_test_results.json', 'w') as f:
        json.dump({
            "summary": {
                "tests_run": tester.tests_run,
                "tests_passed": tester.tests_passed,
                "success_rate": (tester.tests_passed/tester.tests_run*100) if tester.tests_run > 0 else 0,
                "timestamp": datetime.now().isoformat()
            },
            "results": tester.test_results
        }, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())