# Práctica Cluster con Node Express

## Sumario:

1. Preparación del entorno
2. Despliegue sin cluster
3. Despliegue con cluster nativo
4. Métricas de rendimiento
5. Gestión de procesos con PM2
6. Cuestiones

## 1. Preparación del entorno

Para esta práctica utilizaremos una máquina virtual con vagrant. Primero, creamos el directorio del proyecto e inicializamos la estructura básica:

```
mkdir cluster-demos
cd cluster-demos
npm init -y

```

Instalamos la dependencia `express` para el servidor web:

`npm install express`

A continuación, instalamos globalmente las herramientas necesarias para las pruebas de carga y la gestión de procesos:

```
sudo npm install -g loadtest
sudo npm install -g pm2

```

## 2. Despliegue sin cluster

Creamos el fichero `no-cluster.js`. Esta aplicación contiene una ruta `/api/:n` que simula una operación intensiva para bloquear el hilo de ejecución.

Iniciamos la aplicación: `node no-cluster.js`.

Para verificar el bloqueo, accedemos a `http://localhost:3000/api/5000000000` en una pestaña y, simultáneamente, intentamos acceder a la raíz en otra pestaña. Observamos que la segunda petición queda en espera.

![Captura de pantalla donde una petición conlleva muchisimos recursos y otra no, donde la primera es la primera en ejecutarse](./capturas/captura1.png)

## 3. Despliegue con cluster nativo

Creamos el fichero `with-cluster.js` utilizando el módulo `cluster`. El proceso maestro hace un `fork` por cada núcleo de la CPU y reinicia los workers si mueren.

Al ejecutarlo, comprobamos por consola que se inician múltiples workers. Las peticiones concurrentes ahora se atienden sin bloqueo.

![Captura de pantalla donde las peticiones se atienden debidamentes, sin tener que esperar unas a otras](./capturas/captura2.png)

## 4. Métricas de rendimiento

Utilizamos `loadtest` para comparar el rendimiento. Ejecutamos 1000 peticiones con una concurrencia de 100.

Prueba sin cluster:

`loadtest http://localhost:3000/api/500000 -n 1000 -c 100`

Obtenemos una media baja de peticiones por segundo (RPS) y una latencia alta.

![Captura de pantalla del resultado de loadtest para la versión sin cluster](./capturas/captura3.png)

Prueba con cluster:

Repetimos la prueba con la aplicación clusterizada.

Observamos un aumento considerable en las RPS y una reducción de la latencia.

![Captura de pantalla del resultado de loadtest para la versión con cluster](./capturas/captura4.png)

## 5. Gestión de procesos con PM2

Para automatizar la gestión, utilizamos PM2 con la aplicación original (`no-cluster.js`).

Ejecutamos la aplicación en modo cluster utilizando todos los núcleos disponibles (`-i 0`):

`pm2 start no-cluster.js -i 0`

![Captura de pantalla de la tabla de PM2](./capturas/captura5.png)

Para persistir la configuración, generamos el archivo `ecosystem.config.js` con:

`pm2 ecosystem`

Editamos el fichero para definir el modo de ejecución:

```
module.exports = {
  apps: [
    {
      name: "app-cluster",
      script: "./no-cluster.js",
      instances: 0,
      exec_mode: "cluster",
    },
  ],
};
```

Arrancamos el servicio con `pm2 start ecosystem.config.js`.

Comprobamos el estado y monitorización de los procesos con los siguientes comandos:

```
pm2 ls
pm2 logs
pm2 monit
```

![Captura de pantalla de todo el estado de PM2](./capturas/captura6.png)

## 6. Cuestiones

**¿Por qué en algunos casos concretos, como este, la aplicación sin clusterizar tiene mejores resultados?**

Esto ocurre cuando la carga de trabajo por petición es muy baja. El sistema de cluster introduce un sobrecoste por la gestión de múltiples procesos y la comunicación entre procesos para el balanceo de carga. Si la tarea es muy simple, el tiempo empleado en gestionar el cluster supera al tiempo ganado por la paralelización, haciendo que el modelo de un solo hilo sea más eficiente en ese escenario específico.
