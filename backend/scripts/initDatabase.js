const {
  syncDatabase,
  Estado,
  Usuario,
  Producto,
  Proveedor,
  Listaescolar,
  Itemlista,
  Precioproveedor,
} = require('../models');

const initDatabase = async () => {
  try {
    // Sync database without dropping tables
    await syncDatabase({ alter: true });

    const estadoActivo = await Estado.findOrCreate({
      where: { nombreestado: 'Activo' },
      defaults: { nombreestado: 'Activo' },
    });

    const estadoPendiente = await Estado.findOrCreate({
      where: { nombreestado: 'Pendiente' },
      defaults: { nombreestado: 'Pendiente' },
    });

    const estadoCompletado = await Estado.findOrCreate({
      where: { nombreestado: 'Completado' },
      defaults: { nombreestado: 'Completado' },
    });

    console.log('Estados creados correctamente');

    const adminUser = await Usuario.findOrCreate({
      where: { email: 'admin@papeleria.com' },
      defaults: {
        nombre: 'Administrador',
        email: 'admin@papeleria.com',
        contrasena: 'admin123',
        idestado: estadoActivo[0].idestado,
        rol: 'admin',
      },
    });

    const clienteUser = await Usuario.findOrCreate({
      where: { email: 'cliente@papeleria.com' },
      defaults: {
        nombre: 'Cliente Prueba',
        email: 'cliente@papeleria.com',
        contrasena: 'cliente123',
        idestado: estadoActivo[0].idestado,
        rol: 'cliente',
      },
    });

    console.log('Usuarios creados correctamente');

    const proveedor1 = await Proveedor.findOrCreate({
      where: { nombre: 'Distribuidora Escolar S.A.' },
      defaults: {
        nombre: 'Distribuidora Escolar S.A.',
        direccion: 'Av. Principal 123',
        telefono: '555-1234',
        email: 'ventas@distribuidora.com',
      },
    });

    const proveedor2 = await Proveedor.findOrCreate({
      where: { nombre: 'Papelería Mayorista' },
      defaults: {
        nombre: 'Papelería Mayorista',
        direccion: 'Calle Comercio 456',
        telefono: '555-5678',
        email: 'info@mayorista.com',
      },
    });

    console.log('Proveedores creados correctamente');

    const productos = [
      {
        nombre: 'Cuaderno 100 hojas',
        marca: 'Norma',
        precioreferencial: 2.5,
        unidad: 'unidad',
      },
      {
        nombre: 'Lápiz HB',
        marca: 'Faber-Castell',
        precioreferencial: 0.5,
        unidad: 'unidad',
      },
      {
        nombre: 'Borrador blanco',
        marca: 'Pelikan',
        precioreferencial: 0.3,
        unidad: 'unidad',
      },
      {
        nombre: 'Tijeras escolares',
        marca: 'Maped',
        precioreferencial: 3.0,
        unidad: 'unidad',
      },
      {
        nombre: 'Pegamento en barra',
        marca: 'UHU',
        precioreferencial: 1.5,
        unidad: 'unidad',
      },
    ];

    for (const prod of productos) {
      const [producto] = await Producto.findOrCreate({
        where: { nombre: prod.nombre },
        defaults: prod,
      });

      await Precioproveedor.findOrCreate({
        where: {
          idproducto: producto.idproducto,
          idproveedor: proveedor1[0].idproveedor,
        },
        defaults: {
          idproducto: producto.idproducto,
          idproveedor: proveedor1[0].idproveedor,
          precio: prod.precioreferencial,
        },
      });

      await Precioproveedor.findOrCreate({
        where: {
          idproducto: producto.idproducto,
          idproveedor: proveedor2[0].idproveedor,
        },
        defaults: {
          idproducto: producto.idproducto,
          idproveedor: proveedor2[0].idproveedor,
          precio: prod.precioreferencial * 0.95,
        },
      });
    }

    console.log('Productos y precios creados correctamente');

    console.log('\nBase de datos inicializada correctamente');
    console.log('\nCredenciales de acceso:');
    console.log('Admin: admin@papeleria.com / admin123');
    console.log('Cliente: cliente@papeleria.com / cliente123');

    process.exit(0);
  } catch (error) {
    console.error('Error al inicializar la base de datos:', error);
    process.exit(1);
  }
};

initDatabase();
