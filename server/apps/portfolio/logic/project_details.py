from django.views.generic import DetailView

from server.apps.portfolio.models import Project


class ProjectDetailsView(DetailView):
    model = Project
    template_name = "portfolio/partials/project_details_in_modal.html"
    context_object_name = "project"
