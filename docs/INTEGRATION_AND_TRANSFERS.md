# Integración, objetivos y transferencias

## Objetivos

La pantalla mantiene el skeleton completo hasta resolver objetivos, resumen y presupuesto de Cashy. El panel de presupuesto se muestra siempre: presenta importes cuando existe una vinculación válida y `N/A` con una explicación cuando no está disponible.

La barra lateral puede contraerse dejando visibles los iconos. El item Objetivos despliega los objetivos activos en orden alfabético para navegar entre ellos sin volver al listado.

## Aportes desde Cashy

Al abrir el formulario de aporte se consulta una vez el presupuesto disponible. La confirmación muestra el progreso mediante notificaciones y cierra el modal; si el servidor deja la operación pendiente, se conserva la clave para recuperar su estado sin duplicarla.

La actividad de Cashy comparte el panel de actividad del objetivo. Cada fila abre su detalle y las acciones disponibles se muestran como iconos accesibles.

## Registro de transferencia

El formulario de operaciones registra solo conversiones. Indica origen, destino, cantidades y plataforma. Cuando participa ARS o USD, la moneda de valuación y el valor se completan con la cantidad correspondiente. En los intercambios entre inversiones, el usuario indica su valor recibido en ARS o USD y la cotización ARS por USD. Al entregar una inversión, el resumen muestra la diferencia entre ese valor y su costo promedio, incluso si el destino es otra inversión. La aplicación calcula el precio unitario a partir del valor total y la cantidad recibida.

ARS y USD aparecen como efectivo disponible en el objetivo de destino. USDT se muestra como posición. Para cambiar una moneda o activo por otro, se usa la operación Conversión en el objetivo: el formulario pide activo y cantidad de origen, activo y cantidad recibida, plataforma y valor de referencia. Una transferencia conserva la misma unidad y no crea una inversión.

En conversiones directas ARS/USD, la cotización efectiva puede ingresarse redondeada a dos decimales. El cliente y la API toleran una diferencia de hasta medio centavo de cotización por USD convertido, más un centavo de ARS. Los saldos se ajustan por las cantidades reales de origen y destino, sin modificarlas para que coincidan con la cotización.

Al cargar saldos iniciales, ARS y USD se ingresan como efectivo; USDT se ingresa como posición. Las compras y ventas anteriores permanecen en el historial, aunque el formulario nuevo ofrece únicamente Conversión.

El formulario dice `Registrar transferencia` porque Growly no ejecuta una transferencia real. El usuario elige:

- origen disponible del objetivo actual;
- objetivo y plataforma de destino;
- importe o cantidad;
- comisión en la misma unidad;
- notas opcionales.

El cliente valida formato, precisión, destino distinto y disponibilidad consultada. El backend vuelve a validar todo al confirmar.

Durante el procesamiento se guarda en `localStorage` la clave y el objetivo de origen; el borrador queda en `sessionStorage`. No se permite crear otra solicitud ni reintentar la misma mientras el servidor indica que continúa procesándose. Un estado definitivo limpia ambos registros.

## Estados esperados

- `pending`: recibida y todavía sin resultado definitivo;
- `completed`: débito, crédito y eventual comisión registrados;
- `rejected`: no produjo movimientos y muestra la causa.

## Verificación

```bash
npm run lint
npm run test:unit
npm run build
```
