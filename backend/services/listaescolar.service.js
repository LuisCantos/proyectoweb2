const {
  Listaescolar,
  Usuario,
  Estado,
  Itemlista,
  Producto,
} = require('../models');

class ListaescolarService {
  async getAll() {
    return await Listaescolar.findAll({
      include: [
        { model: Usuario, attributes: ['idusuario', 'nombre', 'email'] },
        { model: Estado },
        {
          model: Itemlista,
          include: [Producto],
        },
      ],
    });
  }

  async getById(id) {
    return await Listaescolar.findByPk(id, {
      include: [
        { model: Usuario, attributes: ['idusuario', 'nombre', 'email'] },
        { model: Estado },
        {
          model: Itemlista,
          include: [Producto],
        },
      ],
    });
  }

  async getByUsuario(idusuario) {
    return await Listaescolar.findAll({
      where: { idusuario },
      include: [
        { model: Estado },
        {
          model: Itemlista,
          include: [Producto],
        },
      ],
    });
  }

  async create(data) {
    return await Listaescolar.create(data);
  }

  async update(id, data) {
    const lista = await Listaescolar.findByPk(id);
    if (!lista) throw new Error('Lista no encontrada');
    return await lista.update(data);
  }

  async delete(id) {
    const lista = await Listaescolar.findByPk(id);
    if (!lista) throw new Error('Lista no encontrada');
    await lista.destroy();
    return { message: 'Lista eliminada' };
  }
}

module.exports = new ListaescolarService();
