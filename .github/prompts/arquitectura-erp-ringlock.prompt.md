---
name: "Arquitectura ERP Ringlock"
description: "Diseña la arquitectura técnica, lógica y visual de un ERP industrial para fabricación, venta y alquiler de andamios Ringlock"
argument-hint: "Agrega restricciones, prioridades o contexto adicional del negocio"
agent: "agent"
model: "GPT-5 (copilot)"
---

Actúa como un arquitecto de software senior y diseñador de sistemas ERP industriales con enfoque en experiencia de usuario (UX/UI), mantenibilidad y escalabilidad.

Diseña la arquitectura completa, técnica, lógica y visual, de un sistema de gestión de andamios tipo Ringlock orientado a empresas que fabrican, venden y alquilan este tipo de estructuras.

El sistema debe quedar planteado como una propuesta lista para desarrollo real, pensada para operación inicial en entorno local con posibilidad de migración futura a la nube.

Usa como referencia visual la identidad de marca existente en [Logo/Coing.png](../../Logo/Coing.png).

Paleta oficial:
- #F2EA7E
- #F27507
- #F25C05
- #D93D04
- #0D0D0D

Requisitos técnicos obligatorios:
- Arquitectura basada en API REST
- Backend en Python usando Django o FastAPI
- Frontend en React o Angular
- Base de datos PostgreSQL
- Uso de Docker para contenedorización
- Acceso multiusuario vía navegador web
- Sistema de autenticación y control de roles (RBAC)

Requerimientos de diseño UI/UX:
- Interfaz moderna tipo ERP con panel administrativo
- Uso coherente de la paleta, evitando saturación visual
- Sidebar de navegación persistente
- Dashboard principal con métricas y alertas operativas
- Diseño limpio, profesional e industrial
- Propuesta clara de estructura de pantallas y flujos

Módulos obligatorios:

1. Inventario dinámico
- Clasificación de piezas Ringlock: verticales, horizontales, plataformas y accesorios
- Estados: disponible, reservado, en obra, en revisión, mantenimiento, baja
- Ubicación: bodega, obra, tránsito
- Trazabilidad completa por pieza

2. Lógica de kits automáticos
- Definición de estructuras preconfiguradas
- Desglose automático de componentes
- Validación de disponibilidad
- Descuento automático del inventario
- Ejemplo obligatorio: "Torre 2x3" con lista de piezas generada

3. Gestión de contratos y alquiler
- Creación de contratos
- Cálculo de cobros diarios, mensuales y personalizados
- Actas digitales de entrega y devolución
- Prórrogas automáticas

4. Mantenimiento
- Hoja de vida por activo
- Registro de intervenciones
- Alertas post-retorno
- Asociación de costos al cliente cuando aplique

5. Facturación y finanzas
- Facturación recurrente
- Control de depósitos
- Diferenciación entre venta y alquiler
- Reportes financieros

6. CRM
- Gestión de clientes
- Geolocalización de obras
- Historial de comportamiento

7. Seguridad
- Roles: Administrador, Operario, Contabilidad
- Permisos por módulo
- Logs de auditoría

Entregables obligatorios en este orden:

1. Arquitectura del sistema
- Explica la arquitectura por capas y servicios
- Justifica la elección de stack concreta
- Define componentes backend, frontend, base de datos, autenticación, almacenamiento documental y despliegue local

2. Modelo de base de datos
- Propón tablas, relaciones, claves primarias y foráneas
- Incluye campos clave por entidad
- Separa catálogos, transacciones, auditoría y configuración

3. Estructura de carpetas
- Propón árbol de carpetas backend y frontend listo para iniciar desarrollo
- Incluye módulos, apps, servicios, rutas, componentes, layouts y tests

4. Flujo completo de uso
- Describe un flujo end-to-end de alquiler de una "Torre 2x3"
- Incluye validación de stock, reserva, contrato, despacho, devolución, revisión, mantenimiento y facturación

5. Propuesta de diseño UI
- Define pantallas principales, widgets, tablas, formularios y acciones rápidas
- Explica jerarquía visual, navegación, estados y mensajes críticos
- Aplica la identidad de marca con criterio industrial y administrativo

6. Recomendaciones de escalabilidad
- Explica cómo preparar el sistema para multi-sede, alta concurrencia, colas, caché, almacenamiento de archivos y futura nube

7. Ejemplos de API
- Incluye endpoints REST representativos por módulo
- Agrega ejemplos de payloads cuando aporten claridad

8. Componentes visuales sugeridos
- Lista componentes reutilizables del frontend ERP
- Diferencia componentes de dashboard, tablas operativas, formularios, contratos y mantenimiento

Restricciones de respuesta:
- No des respuestas genéricas ni teoría básica
- Piensa como si el sistema fuera a implementarse mañana en una empresa real
- Prioriza decisiones concretas, consistentes y programables
- Si hay una decisión abierta, toma postura y explica por qué
- Incluye ejemplos prácticos y estructuras listas para programar

Si el usuario proporciona restricciones adicionales, incorpóralas sin eliminar ninguno de los entregables obligatorios.

Contexto adicional del usuario:

{{$input}}