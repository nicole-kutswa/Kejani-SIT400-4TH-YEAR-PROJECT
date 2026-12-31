from django.contrib import admin
from .models import (
    StudentProfile,
    Preferences,
    RoomListing,
    StudentVerification,
)

admin.site.register(StudentProfile)
admin.site.register(Preferences)
admin.site.register(StudentVerification)


@admin.register(RoomListing)
class RoomListingAdmin(admin.ModelAdmin):
    list_display = (
        'title',
        'owner',
        'location',
        'total_rent',
        'status',
        'is_active',
        'created_at',
    )

    list_filter = (
        'status',
        'is_active',
        'location',
    )

    search_fields = (
        'title',
        'owner__username',
        'location',
    )

    list_editable = (
        'status',
        'is_active',
    )