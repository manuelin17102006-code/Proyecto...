# Finanzas Claras

Aplicación web local y privada para organizar ingresos personales, gastos, presupuestos, metas de ahorro, cuentas multimoneda y liquidación de deudas con base de datos SQLite en tu computadora.

## Características principales

- **Base de datos SQLite local (`data/finanzas.db`)** con respaldo descargable en `.db`, `.json` y reportes `.csv`.
- **Seguridad local con PIN (4–6 dígitos)** y botón rápido para ocultar/mostrar montos en pantalla.
- **Cuentas y billeteras con saldo real**: banco/débito, efectivo, billeteras digitales y cuentas de ahorro, con transferencias entre cuentas (incluyendo multimoneda).
- **Multimoneda 100% offline**: define tu moneda principal y edita manualmente los tipos de cambio.
- **Control integral de deudas**: deudas simples, compras en cuotas/MSI, préstamos y tarjetas; abonos ligados a cuenta (separados de gastos cotidianos), ajustes de saldo y **simulador Bola de Nieve vs Avalancha**.
- **Ingresos y gastos recurrentes automáticos**: al llegar la fecha programada se registran automáticamente.
- **Presupuestos mensuales por categoría y Metas de ahorro**: seguimiento con alertas al 80%/100% y aportes vinculados a cuenta.
- **Importación guiada desde CSV**: mapea columnas de extractos bancarios con detección de duplicados.
- **Modo claro / oscuro y diseño responsivo**: accesible también desde tu celular conectado a la misma red Wi-Fi.

## Cómo iniciar

1. Instala dependencias (si aún no se han instalado) y compila:
   ```powershell
   npm install
   npm run build
   ```
2. Inicia la aplicación (o haz doble clic en `iniciar-finanzas.bat`):
   ```powershell
   npm start
   ```
3. Abre `http://localhost:3001` en tu navegador (la consola también mostrará la URL Wi-Fi para abrirla desde tu celular).

Para desarrollo con recarga en vivo:
```powershell
npm run dev
```
