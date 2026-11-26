from django.contrib import admin

from server.apps.portfolio.models import Project


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ("name", "tag", "repo_link", "created_at")
    search_fields = ("name", "tag", "description")
