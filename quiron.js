
const IngeniaQuiron = (() => {

  let efemerides = null;

  async function cargar() {

    if (efemerides) return efemerides;

    const respuesta = await fetch("./chiron.json");

    if (!respuesta.ok) {
      throw new Error("No se pudieron cargar las efemérides de Quirón");
    }

    efemerides = await respuesta.json();

    return efemerides;
  }

  function normalizar(angulo) {
    return ((angulo % 360) + 360) % 360;
  }

  async function calcular(fechaUTC) {

    const tabla = await cargar();

    const inicio = Date.parse(
      tabla.start + "T00:00:00Z"
    );

    const fecha = new Date(fechaUTC).getTime();

    const dias = (fecha - inicio) /
      (86400000 * tabla.stepDays);

    if (
      !Number.isFinite(dias) ||
      dias < 0 ||
      dias > tabla.data.length - 1
    ) {
      throw new Error("Fecha fuera del rango de Quirón");
    }

    const i = Math.min(
      Math.floor(dias),
      tabla.data.length - 2
    );

    const fraccion = dias - i;

    const a = tabla.data[i];
    const b = tabla.data[i + 1];

    const diferencia =
      normalizar(b[0] - a[0] + 180) - 180;

    const longitud = normalizar(
      a[0] + diferencia * fraccion
    );

    const latitud =
      a[1] + (b[1] - a[1]) * fraccion;

    return {
      planeta: "Quirón",
      glifo: "⚷",
      longitud: longitud,
      latitud: latitud,
      retrogrado: diferencia < 0
    };
  }

  return {
    cargar,
    calcular
  };

})();
