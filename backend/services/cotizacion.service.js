const {
  Cotizacion,
  Detallecotizacion,
  Producto,
  Usuario,
  Listaescolar,
  Proveedor,
} = require('../models');
const pdfParse = require('pdf-parse');
const fs = require('fs');

const createCotizacion = async (userId, items) => {
  let total = 0;
  const cotizacionItems = [];
  const detallesData = [];

  // Procesar items y calcular total
  for (const item of items) {
    const producto = await Producto.findByPk(item.productId);
    if (producto) {
      const precioUnitario = parseFloat(producto.precioreferencial);
      const subtotal = precioUnitario * item.quantity;

      cotizacionItems.push({
        productId: String(producto.idproducto),
        name: producto.nombre,
        brand: producto.marca || 'N/A',
        quantity: item.quantity,
        price: precioUnitario,
      });

      detallesData.push({
        idproducto: producto.idproducto,
        cantidad: item.quantity,
        preciounitario: precioUnitario,
        subtotal: subtotal,
      });

      total += subtotal;
    }
  }

  // Crear la cotización en la base de datos
  const cotizacion = await Cotizacion.create({
    idusuario: userId,
    items: JSON.stringify(cotizacionItems),
    total,
    estado: 'pendiente',
    fecha: new Date(),
  });

  // Crear los detalles de la cotización
  for (const detalleData of detallesData) {
    await Detallecotizacion.create({
      idcotizacion: cotizacion.idcotizacion,
      ...detalleData,
    });
  }

  return {
    id: cotizacion.idcotizacion,
    userId,
    items: cotizacionItems,
    total,
    status: 'pendiente',
    createdAt: cotizacion.fechacreacion,
    updatedAt: cotizacion.fechamodificacion,
  };
};

const processPdfCotizacion = async (userId, file) => {
  const dataBuffer = fs.readFileSync(file.path);
  const pdfData = await pdfParse(dataBuffer);
  const text = pdfData.text;

  const productos = await Producto.findAll();
  const foundItems = [];
  const detallesData = [];

  for (const producto of productos) {
    const regex = new RegExp(producto.nombre, 'gi');
    const matches = text.match(regex);

    if (matches) {
      const quantityRegex = new RegExp(
        `(\\d+)\\s*${producto.nombre}|${producto.nombre}\\s*(\\d+)`,
        'gi'
      );
      const quantityMatch = text.match(quantityRegex);
      const quantity = quantityMatch
        ? parseInt(quantityMatch[0].match(/\d+/)[0])
        : 1;

      const precioUnitario = parseFloat(producto.precioreferencial);
      const subtotal = precioUnitario * quantity;

      foundItems.push({
        productId: String(producto.idproducto),
        name: producto.nombre,
        brand: producto.marca || 'N/A',
        quantity,
        price: precioUnitario,
      });

      detallesData.push({
        idproducto: producto.idproducto,
        cantidad: quantity,
        preciounitario: precioUnitario,
        subtotal: subtotal,
      });
    }
  }

  const total = foundItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  // Guardar la cotización en la base de datos
  const cotizacion = await Cotizacion.create({
    idusuario: userId,
    items: JSON.stringify(foundItems),
    total,
    estado: 'pendiente',
    pdffile: file.filename,
    fecha: new Date(),
  });

  // Crear los detalles de la cotización
  for (const detalleData of detallesData) {
    await Detallecotizacion.create({
      idcotizacion: cotizacion.idcotizacion,
      ...detalleData,
    });
  }

  return {
    message: 'PDF procesado exitosamente',
    quote: {
      id: cotizacion.idcotizacion,
      userId,
      items: foundItems,
      total,
      status: 'pendiente',
      pdfFile: file.filename,
      createdAt: cotizacion.fechacreacion,
      updatedAt: cotizacion.fechamodificacion,
    },
    itemsFound: foundItems.length,
  };
};

const getCotizacionesByUsuario = async (userId) => {
  try {
    const cotizaciones = await Cotizacion.findAll({
      where: { idusuario: userId },
      include: [
        {
          model: Usuario,
          attributes: ['idusuario', 'nombre', 'email'],
        },
        {
          model: Detallecotizacion,
          include: [
            {
              model: Producto,
              attributes: [
                'idproducto',
                'nombre',
                'marca',
                'precioreferencial',
              ],
            },
          ],
        },
      ],
      order: [['fechacreacion', 'DESC']],
    });

    // Transformar al formato esperado por el frontend
    return cotizaciones.map((cot) => {
      const items = cot.Detallecotizacions.map((detalle) => ({
        productId: String(detalle.idproducto),
        name: detalle.Producto.nombre,
        brand: detalle.Producto.marca || 'N/A',
        quantity: detalle.cantidad,
        price: parseFloat(detalle.preciounitario),
      }));

      return {
        id: cot.idcotizacion,
        userId: cot.idusuario,
        user: cot.Usuario
          ? {
              id: cot.Usuario.idusuario,
              name: cot.Usuario.nombre,
              email: cot.Usuario.email,
            }
          : null,
        items: items,
        total: parseFloat(cot.total),
        status: cot.estado || 'pendiente',
        createdAt: cot.fechacreacion,
        updatedAt: cot.fechamodificacion,
      };
    });
  } catch (error) {
    console.error('Error obteniendo cotizaciones del usuario:', error);
    return [];
  }
};

const getAllCotizaciones = async () => {
  try {
    const cotizaciones = await Cotizacion.findAll({
      include: [
        {
          model: Usuario,
          attributes: ['idusuario', 'nombre', 'email'],
        },
        {
          model: Detallecotizacion,
          include: [
            {
              model: Producto,
              attributes: [
                'idproducto',
                'nombre',
                'marca',
                'precioreferencial',
              ],
            },
          ],
        },
      ],
      order: [['fechacreacion', 'DESC']],
    });

    // Transformar al formato esperado por el frontend
    return cotizaciones.map((cot) => {
      const items = cot.Detallecotizacions.map((detalle) => ({
        productId: String(detalle.idproducto),
        name: detalle.Producto.nombre,
        brand: detalle.Producto.marca || 'N/A',
        quantity: detalle.cantidad,
        price: parseFloat(detalle.preciounitario),
      }));

      return {
        id: cot.idcotizacion,
        userId: cot.idusuario,
        user: cot.Usuario
          ? {
              id: cot.Usuario.idusuario,
              name: cot.Usuario.nombre,
              email: cot.Usuario.email,
            }
          : null,
        items: items,
        total: parseFloat(cot.total),
        status: cot.estado || 'pendiente',
        createdAt: cot.fechacreacion,
        updatedAt: cot.fechamodificacion,
      };
    });
  } catch (error) {
    console.error('Error obteniendo todas las cotizaciones:', error);
    return [];
  }
};

const updateCotizacionStatus = async (id, status) => {
  try {
    const cotizacion = await Cotizacion.findByPk(id, {
      include: [
        {
          model: Usuario,
          attributes: ['idusuario', 'nombre', 'email'],
        },
        {
          model: Detallecotizacion,
          include: [
            {
              model: Producto,
              attributes: [
                'idproducto',
                'nombre',
                'marca',
                'precioreferencial',
              ],
            },
          ],
        },
      ],
    });

    if (!cotizacion) {
      return null;
    }

    cotizacion.estado = status;
    await cotizacion.save();

    const items = cotizacion.Detallecotizacions.map((detalle) => ({
      productId: String(detalle.idproducto),
      name: detalle.Producto.nombre,
      brand: detalle.Producto.marca || 'N/A',
      quantity: detalle.cantidad,
      price: parseFloat(detalle.preciounitario),
    }));

    return {
      id: cotizacion.idcotizacion,
      userId: cotizacion.idusuario,
      user: cotizacion.Usuario
        ? {
            id: cotizacion.Usuario.idusuario,
            name: cotizacion.Usuario.nombre,
            email: cotizacion.Usuario.email,
          }
        : null,
      items: items,
      total: parseFloat(cotizacion.total),
      status: cotizacion.estado,
      createdAt: cotizacion.fechacreacion,
      updatedAt: cotizacion.fechamodificacion,
    };
  } catch (error) {
    console.error('Error actualizando estado de cotización:', error);
    return null;
  }
};

module.exports = {
  createCotizacion,
  processPdfCotizacion,
  getCotizacionesByUsuario,
  getAllCotizaciones,
  updateCotizacionStatus,
};
