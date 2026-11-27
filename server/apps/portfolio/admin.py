from django.contrib import admin
from django.utils.html import format_html

from server.apps.portfolio.models import Project, Tag


@admin.register(Tag)
class TagAdmin(admin.ModelAdmin):
    list_display = ("name", "preview", "color")
    list_filter = ("color",)
    search_fields = ("name",)

    @admin.display(description="Preview")
    def preview(self, obj):
        hex_color = Tag.COLOR_HEX.get(obj.color, "#6B6B73")
        return format_html(
            '<span style="display:inline-block;padding:2px 10px;border-radius:999px;'
            'border:1px solid {0}59;background:{0}1F;color:{0};font-size:12px">{1}</span>',
            hex_color,
            obj.name,
        )


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ("name", "tag_list", "repo_link", "created_at")
    list_filter = ("tags",)
    search_fields = ("name", "description", "tags__name")
    autocomplete_fields = ("tags",)

    def get_queryset(self, request):
        return super().get_queryset(request).prefetch_related("tags")

    @admin.display(description="Tags")
    def tag_list(self, obj):
        return ", ".join(tag.name for tag in obj.tags.all())
