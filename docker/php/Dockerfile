FROM php:8.2-apache

# Instalación de dependencias del sistema operativo Debian
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpng-dev \
    libjpeg-dev \
    libfreetype6-dev \
    libzip-dev \
    zip \
    unzip \
    default-mysql-client \
    && rm -rf /var/lib/apt/lists/*

# Configuración e instalación de extensiones PHP oficiales
RUN docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install -j$(nproc) \
        pdo_mysql \
        gd \
        zip \
        bcmath

# Habilitación de módulos de Apache para reescritura de URLs y cabeceras CORS
RUN a2enmod rewrite headers

# Configuración del directorio de trabajo
WORKDIR /var/www/html

# Permisos corporativos para almacenamiento de archivos y uploads
RUN chown -R www-data:www-data /var/www/html