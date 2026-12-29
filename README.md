# Centavo

Centavo es una app de finanzas personales para uso individual. Permite anotar gastos desde el celular, poner topes por categoría y ver en el computador cómo va el mes.

Es una sola aplicación web que se instala en el celular (PWA). Está hecha con React y TypeScript, guarda los datos en Supabase y se publica con GitHub Pages.

## Piezas

El código está separado por función, para poder convertir cada módulo en un servicio independiente si algún día hace falta.

| Carpeta | Propósito |
|---|---|
| [`src/modules/auth/`](src/modules/auth/) | Inicio de sesión. |
| [`src/modules/transactions/`](src/modules/transactions/) | Anotar, editar, borrar e importar movimientos. |
| [`src/modules/budgets/`](src/modules/budgets/) | Topes por categoría y cálculo de lo gastado. |
| [`src/modules/alerts/`](src/modules/alerts/) | Aviso al guardar: cuánto queda o por cuánto te pasaste. |
| [`src/modules/reports/`](src/modules/reports/) | Dashboard, gráficas y descarga para Excel. |
| [`src/modules/tips/`](src/modules/tips/) | Consejos de ahorro que aparecen al anotar. |
| [`src/lib/`](src/lib/) | Acceso a los datos, tipos y formatos. |
| [`supabase/schema.sql`](supabase/schema.sql) | Tablas y permisos de la base de datos. |

## Arquitectura

```mermaid
flowchart LR
    C([Celular]) --> P
    O([Computador]) --> P

    subgraph P[Centavo, en GitHub Pages]
        A[auth]
        T[transactions]
        B[budgets]
        N[alerts]
        R[reports]
        T --> N
        B --> N
        B --> R
    end

    P -->|sesión y datos| S[(Supabase)]
```

## Reglas de cálculo

- **Compras con tarjeta de crédito:** suman en su categoría, pero no como dinero que salió de la cuenta. Eso se cuenta al anotar el "Pago de tarjeta", para no sumarlo dos veces.
- **Topes:** aplican desde el mes en que se ponen hasta que haya otro valor en un mes posterior.
- **"Otras compras":** su tope es también el tope de compras con tarjeta.

## Importar desde Excel

En **Movimientos > Importar desde Excel** se puede elegir un archivo `.xlsx` con cualquiera de estas hojas:

- **Movimientos:** una hoja con las columnas `Fecha`, `Concepto`, `Categoría`, `Medio de pago` y `Valor`. Los movimientos que ya están guardados no se repiten.
- **Topes:** una hoja llamada `Presupuesto AAAA`, con los meses en columnas. Reemplaza los topes de ese año.

Los archivos de Excel no se suben al repositorio.

## Probar en el computador

Necesitas [Node.js](https://nodejs.org) 24.

```sh
npm install
npm run dev
```

Sin configurar Supabase, la app abre en modo de prueba y guarda los datos solo en ese navegador.

## Configurar Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. En **SQL Editor**, pega y ejecuta [`supabase/schema.sql`](supabase/schema.sql).
3. En **Authentication > Users**, crea tu usuario con correo y contraseña, y márcalo como confirmado.
4. En la configuración de **Authentication**, desactiva los registros nuevos.
5. Copia la URL del proyecto y la clave **publishable** (o `anon`).
6. Para usarla en el computador, copia `.env.example` como `.env` y pega ahí los dos datos.

La clave publishable puede quedar visible en la página: los permisos de la base de datos hacen que cada usuario vea solo lo suyo. La clave `secret` o `service_role` **nunca** va aquí.

## Publicar en GitHub

1. En **Settings > Secrets and variables > Actions > Variables**, crea `VITE_SUPABASE_URL` y `VITE_SUPABASE_KEY`.
2. En **Settings > Pages**, elige **GitHub Actions** como origen.
3. Cada cambio en la rama `main` se prueba y se publica solo.

Con el plan gratuito de GitHub, Pages requiere que el repositorio sea público. El código queda visible, pero los gastos no: están en Supabase.

## Instalar en el iPhone

Abre la página en Safari, toca **Compartir** y luego **Agregar a pantalla de inicio**.

## Pendiente

- Anotar sin internet.
- Notificaciones en el celular.
- Reporte mensual automático.
