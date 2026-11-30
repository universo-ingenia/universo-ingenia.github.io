// INGENIA - Motor de casas astrologicas
// Version 0.5.1 - Ascendente y Medio Cielo

const IngeniaCasas = (() => {

  const RAD = Math.PI / 180;
  const DEG = 180 / Math.PI;

  function normalizar(grados) {
    return ((grados % 360) + 360) % 360;
  }

  function calcularAngulos(fechaUTC, latitud, longitud) {

    const fecha = new Date(fechaUTC);

    if (!Number.isFinite(fecha.getTime())) {
      throw new Error("Fecha UTC invalida.");
    }

    if (!Number.isFinite(latitud) ||
        !Number.isFinite(longitud) ||
        Math.abs(latitud) >= 90 ||
        Math.abs(longitud) > 180) {
      throw new Error("Coordenadas invalidas.");
    }

    const JD = fecha.getTime() / 86400000 + 2440587.5;

    const T = (JD - 2451545.0) / 36525;

    const oblicuidad =
      23.439291111 -
      0.013004167 * T -
      0.000000164 * T * T +
      0.000000504 * T * T * T;

    const GMST = normalizar(
      280.46061837 +
      360.98564736629 * (JD - 2451545.0) +
      0.000387933 * T * T -
      T * T * T / 38710000
    );

    const tiempoSideral = normalizar(GMST + longitud);

    const theta = tiempoSideral * RAD;
    const epsilon = oblicuidad * RAD;
    const phi = latitud * RAD;

    const medioCielo = normalizar(
      Math.atan2(
        Math.sin(theta),
        Math.cos(theta) * Math.cos(epsilon)
      ) * DEG
    );

    const ascendente = normalizar(
      Math.atan2(
        -Math.cos(theta),
        Math.sin(theta) * Math.cos(epsilon) +
        Math.tan(phi) * Math.sin(epsilon)
      ) * DEG + 180
    );

    return {
      ascendente,
      medioCielo,
      descendente: normalizar(ascendente + 180),
      fondoCielo: normalizar(medioCielo + 180),
      tiempoSideral,
      oblicuidad,
      diaJuliano: JD
    };

  }

  function calcularPlacidus(fechaUTC, latitud, longitud) {

    const angulos = calcularAngulos(
      fechaUTC, latitud, longitud
    );

    const phi = latitud * RAD;
    const eps = angulos.oblicuidad * RAD;
    const theta = angulos.tiempoSideral;

    if (Math.abs(latitud) >= 90 - angulos.oblicuidad) {
      throw new Error(
        "Placidus no disponible en esta latitud."
      );
    }

    function resolver(fraccion, nocturna) {

      let ar = theta + fraccion * 90;

      for (let i = 0; i < 200; i++) {

        const lambda = Math.atan2(
          Math.sin(ar * RAD),
          Math.cos(ar * RAD) * Math.cos(eps)
        );

        const declinacion = Math.asin(
          Math.sin(eps) * Math.sin(lambda)
        );

        const semiArco = Math.acos(
          -Math.tan(phi) * Math.tan(declinacion)
        ) * DEG;

        const siguiente = nocturna
          ? theta + 180 - fraccion * (180 - semiArco)
          : theta + fraccion * semiArco;

        if (Math.abs(siguiente - ar) < 0.0000001) {
          return normalizar(
            Math.atan2(
              Math.sin(siguiente * RAD),
              Math.cos(siguiente * RAD) * Math.cos(eps)
            ) * DEG
          );
        }

        ar = siguiente;
      }

      throw new Error("Placidus: sin convergencia.");
    }

    const casas = [];

    casas[0] = angulos.ascendente;
    casas[1] = resolver(2 / 3, true);
    casas[2] = resolver(1 / 3, true);
    casas[3] = angulos.fondoCielo;

    casas[9] = angulos.medioCielo;
    casas[10] = resolver(1 / 3, false);
    casas[11] = resolver(2 / 3, false);

    casas[4] = normalizar(casas[10] + 180);
    casas[5] = normalizar(casas[11] + 180);
    casas[6] = angulos.descendente;
    casas[7] = normalizar(casas[1] + 180);
    casas[8] = normalizar(casas[2] + 180);

    return {
      sistema: "Placidus",
      angulos,
      casas
    };
  }

  function calcularCasa(longitud, casas) {

    if (!Number.isFinite(longitud) ||
        !Array.isArray(casas) ||
        casas.length !== 12 ||
        !casas.every(Number.isFinite)) {
      throw new Error("Datos de casas invalidos.");
    }

    const planeta = normalizar(longitud);

    for (let i = 0; i < 12; i++) {

      const inicio = normalizar(casas[i]);
      const fin = normalizar(casas[(i + 1) % 12]);

      const amplitud = normalizar(fin - inicio);
      const distancia = normalizar(planeta - inicio);

      if (distancia < amplitud) {
        return i + 1;
      }
    }

    throw new Error("No se pudo asignar la casa.");
  }
   return {
    calcularAngulos,
    calcularPlacidus,
    calcularCasa
  };
})();
