# AgroPulse

## Trabajo Práctico 4 – Desarrollo de Aplicaciones Móviles

AgroPulse es una aplicación móvil orientada al monitoreo y control de establecimientos agrícolas. Permite consultar el estado de los lotes, visualizar sus niveles de humedad, recibir alertas y gestionar comandos de riego.

## Tecnologías utilizadas

- **Frontend:** React Native + TypeScript.
- **Framework:** Expo + Expo Router.
- **Backend y base de datos:** Supabase (PostgreSQL).
- **Autenticación:** Supabase Auth.
- **Actualizaciones:** Supabase Realtime.
- **Mapas:** visualización espacial de los lotes dentro de la aplicación.

## Funcionalidades principales

- Inicio de sesión y gestión de usuarios.
- Visualización de lotes y su ubicación.
- Indicadores de humedad mediante un sistema de semáforos:
  - Verde: humedad óptima.
  - Rojo: humedad baja.
  - Gris: sin conexión o sin lecturas recientes.
- Consulta del detalle de cada lote y sus últimas mediciones.
- Configuración de umbrales mínimos y máximos de humedad.
- Consulta de alertas del establecimiento.
- Envío de comandos para abrir o cerrar válvulas de riego.
- Seguimiento del estado de los comandos: pendiente, realizado, fallido o cancelado.
- Consulta del historial de comandos de riego.
- Información de la cuenta, el usuario y el establecimiento.

## Requisitos previos

Para ejecutar el proyecto se necesita:

- Node.js y npm.
- Expo Go instalado en un dispositivo móvil.
- Una cuenta y un proyecto configurado en Supabase.

## Instalación y ejecución

**1. Clonar el repositorio**

```bash
git clone URL_DEL_REPOSITORIO
```

Ingresar a la carpeta del proyecto:

```bash
cd TP4AgroPulse
```

**2. Instalar las dependencias**

```bash
npm install
```

**3. Configurar las variables de entorno**

Crear un archivo `.env` en la raíz del proyecto y completar las credenciales del proyecto de Supabase:

```env
EXPO_PUBLIC_SUPABASE_URL=URL_DEL_PROYECTO
EXPO_PUBLIC_SUPABASE_ANON_KEY=CLAVE_PUBLICA
```

**4. Iniciar la aplicación**

```bash
npx expo start -c
```

Escanear el código QR desde Expo Go para abrir la aplicación en el dispositivo móvil. También se puede utilizar la opción correspondiente del servidor de Expo para ejecutar la aplicación en un emulador.

> Es necesario contar con la base de datos de Supabase configurada y con los datos de prueba correspondientes para poder utilizar las funcionalidades de la aplicación.

## Pruebas de funcionamiento

Al ejecutar la aplicación se puede comprobar el siguiente recorrido:

1. **Inicio de sesión:** Dentro de la app, se loguea con cualquiera de los roles, optando por el productor usando los siguientes datos
```bash
Correo: productor@agropulse.test
Clave: TPagropulse_
```
3. **Mapa:** visualizar los lotes del establecimiento y sus estados de humedad.
4. **Lotes:** consultar las mediciones y el estado individual de cada lote.
5. **Detalle del lote:** revisar las lecturas, modificar los umbrales y consultar las válvulas.
6. **Comando de riego:** seleccionar una acción, establecer su duración y confirmar el comando.
7. **Historial:** comprobar que el comando se registre y que su estado se actualice.
8. **Alertas:** consultar las situaciones que requieren atención.
9. **Cuenta:** visualizar los datos del usuario y del establecimiento.

## Capturas de pantalla
En esta sección se incorporan capturas de las principales pantallas y funcionalidades de AgroPulse.

<p align="center">
  <img src="../Capturas Actividades/TP4 - A.jpg" width="22%" style="margin: 5px;" alt="TP4 - A">
  <img src="../Capturas Actividades/TP4 - B.jpg" width="22%" style="margin: 5px;" alt="TP4 - B">
  <img src="../Capturas Actividades/TP4 - C.jpg" width="22%" style="margin: 5px;" alt="TP4 - C">
  <img src="../Capturas Actividades/TP4 - D.jpg" width="22%" style="margin: 5px;" alt="TP4 - D">
  <br>
  <img src="../Capturas Actividades/TP4 - E.jpg" width="22%" style="margin: 5px;" alt="TP4 - E">
  <img src="../Capturas Actividades/TP4 - F.jpg" width="22%" style="margin: 5px;" alt="TP4 - F">
  <img src="../Capturas Actividades/TP4 - G.jpg" width="22%" style="margin: 5px;" alt="TP4 - G">
  <img src="../Capturas Actividades/TP4 - H.jpg" width="22%" style="margin: 5px;" alt="TP4 - H">
  <br>
  <img src="../Capturas Actividades/TP4 - I.jpg" width="22%" style="margin: 5px;" alt="TP4 - I">
  <img src="../Capturas Actividades/TP4 - J.jpg" width="22%" style="margin: 5px;" alt="TP4 - J">
</p>




