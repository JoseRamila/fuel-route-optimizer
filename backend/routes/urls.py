from django.urls import path

from routes.views import HealthCheckView, OptimizeFuelRouteView, SampleRouteView


urlpatterns = [
    path("health/", HealthCheckView.as_view(), name="health-check"),
    path("sample/", SampleRouteView.as_view(), name="sample-route"),
    path("optimize-fuel/", OptimizeFuelRouteView.as_view(), name="optimize-fuel"),
]