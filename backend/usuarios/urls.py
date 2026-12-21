"""Rutas del módulo de identidad, registro y perfiles (M1)."""
from django.urls import path

from .views import CsrfView, LoginView, LogoutView, PerfilUsuarioView, RegistroClienteView, ReenviarVerificacionView, VerificarCorreoView, ClientesAdminListView, ClienteAdminDetalleView, ClienteAdminMensajeView, HistorialCambioListView, UsuariosAdminListCreateView, UsuarioAdminRolView, UsuarioAdminEliminarView, UsuarioAdminEstadoView

urlpatterns = [
    path("csrf/", CsrfView.as_view(), name="usuario-csrf"),
    path("login/", LoginView.as_view(), name="usuario-login"),
    path("logout/", LogoutView.as_view(), name="usuario-logout"),
    path("registro/", RegistroClienteView.as_view(), name="usuario-registro"),
    path("verificar-correo/", VerificarCorreoView.as_view(), name="usuario-verificar-correo"),
    path("reenviar-verificacion/", ReenviarVerificacionView.as_view(), name="usuario-reenviar-verificacion"),
    path("perfil/", PerfilUsuarioView.as_view(), name="usuario-perfil"),
    path("clientes/", ClientesAdminListView.as_view(), name="usuario-clientes-admin"),
    path("clientes/<int:cliente_id>/", ClienteAdminDetalleView.as_view(), name="usuario-cliente-detalle"),
    path("clientes/<int:cliente_id>/mensaje/", ClienteAdminMensajeView.as_view(), name="usuario-cliente-mensaje"),
    path("historial/", HistorialCambioListView.as_view(), name="usuario-historial-cambios"),
    path("admin/", UsuariosAdminListCreateView.as_view(), name="usuario-admin-list-create"),
    path("admin/<int:usuario_id>/rol/", UsuarioAdminRolView.as_view(), name="usuario-admin-rol"),
    path("admin/<int:usuario_id>/eliminar/", UsuarioAdminEliminarView.as_view(), name="usuario-admin-eliminar"),
    path("admin/<int:usuario_id>/estado/", UsuarioAdminEstadoView.as_view(), name="usuario-admin-estado"),
]