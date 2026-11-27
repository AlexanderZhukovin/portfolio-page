from django.views.generic import ListView

from server.apps.portfolio.models import Project


class IndexView(ListView):
    model = Project
    context_object_name = "projects"
    template_name = "portfolio/index.html"
    ordering = ("created_at",)

    def get_queryset(self):
        return super().get_queryset().prefetch_related("tags")
