from django.urls import path

from server.apps.portfolio.logic.index import IndexView
from server.apps.portfolio.logic.project_details import ProjectDetailsView

urlpatterns = [
    path("", IndexView.as_view(), name="index"),
    path("project/<int:pk>/", ProjectDetailsView.as_view(), name="project-details"),
]
