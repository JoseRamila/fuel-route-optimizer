from unittest.mock import Mock, patch

import requests
from django.test import SimpleTestCase, override_settings

from routes.services.routing_client import RoutingServiceError, get_driving_route, get_route


class RoutingClientTests(SimpleTestCase):
    @override_settings(OPENROUTESERVICE_API_KEY="")
    @patch("routes.services.routing_client.requests.get")
    def test_missing_key_explains_sample_mode_without_network(self, get):
        with self.assertRaises(RoutingServiceError) as context:
            get_route("Chicago", "Houston")

        self.assertEqual(context.exception.status_code, 503)
        self.assertIn("sample", str(context.exception))
        get.assert_not_called()

    @override_settings(OPENROUTESERVICE_API_KEY="test-key")
    @patch("routes.services.routing_client.requests.get")
    def test_timeout_returns_sanitized_gateway_timeout(self, get):
        get.side_effect = requests.Timeout("upstream detail")

        with self.assertRaises(RoutingServiceError) as context:
            get_route("Chicago", "Houston")

        self.assertEqual(context.exception.status_code, 504)
        self.assertNotIn("upstream detail", str(context.exception))

    @override_settings(OPENROUTESERVICE_API_KEY="test-key")
    @patch("routes.services.routing_client.requests.get")
    def test_no_geocoding_match_is_an_actionable_validation_error(self, get):
        get.return_value = Mock()
        get.return_value.json.return_value = {"features": []}

        with self.assertRaises(RoutingServiceError) as context:
            get_route("Chicago", "Houston")

        self.assertEqual(context.exception.status_code, 422)

    @patch("routes.services.routing_client.requests.post")
    def test_malformed_route_is_not_reported_as_success(self, post):
        post.return_value = Mock()
        post.return_value.json.return_value = {"features": [{}]}

        with self.assertRaises(RoutingServiceError) as context:
            get_driving_route([-87.63, 41.88], [-95.37, 29.76])

        self.assertEqual(context.exception.status_code, 502)
