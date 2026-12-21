from django.contrib import admin
from .models import EmpresaCliente, Usuario


@admin.register(Usuario)
class UsuarioAdmin(admin.ModelAdmin):
    list_display = ("id", "email", "first_name", "rut", "telefono", "cargo", "rol", "empresa", "is_active")
    list_filter = ("rol", "is_active", "correo_verificado")
    search_fields = ("email", "first_name", "last_name")


@admin.register(EmpresaCliente)
class EmpresaClienteAdmin(admin.ModelAdmin):
    list_display = ("id", "rut", "razon_social", "telefono", "creado_en")
    search_fields = ("rut", "razon_social")

from .models import HistorialCambio

@admin.register(HistorialCambio)
class HistorialCambioAdmin(admin.ModelAdmin):
    list_display = ("fecha", "usuario_nombre", "accion", "modulo", "ruta", "codigo_estado")
    list_filter = ("accion", "modulo", "fecha")
    search_fields = ("usuario_nombre", "ruta", "detalle")
    readonly_fields = ("usuario", "usuario_nombre", "accion", "metodo", "modulo", "ruta", "detalle", "codigo_estado", "fecha")
