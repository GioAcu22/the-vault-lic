export class Suceso {
    constructor(titulo, anio, mes, dia, descripcion, imagen, id = null) {
        this.titulo = titulo;
        this.anio = anio;
        this.mes = mes;
        this.dia = dia;
        this.descripcion = descripcion;
        this.imagen = imagen;
        this.id = id; // El id es numerico 1..2..4;
    }
}
