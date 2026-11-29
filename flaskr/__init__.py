import os

from flask import Flask

from . import db
from . import auth
from . import blog


def create_app(test_config=None):
    # создаём и настраиваем приложение
    app = Flask(__name__, instance_relative_config=True)

    # На Netrun базу храним в постоянной папке /data, локально — в instance
    if os.path.isdir('/data'):
        database = os.path.join('/data', 'flaskr.sqlite')
    else:
        database = os.path.join(app.instance_path, 'flaskr.sqlite')

    app.config.from_mapping(
        SECRET_KEY=os.environ.get('SECRET_KEY', 'dev'),
        DATABASE=database,
    )

    if test_config is None:
        # загружаем config.py из папки instance, если он есть
        app.config.from_pyfile('config.py', silent=True)
    else:
        app.config.from_mapping(test_config)

    # гарантируем, что папка instance существует
    os.makedirs(app.instance_path, exist_ok=True)

    @app.route('/hello')
    def hello():
        return 'Hello, World!'

    db.init_app(app)
    app.register_blueprint(auth.bp)
    app.register_blueprint(blog.bp)
    app.add_url_rule('/', endpoint='index')

    # Создаём таблицы, только если их ещё нет
    with app.app_context():
        if not db.is_initialized():
            db.init_db()

    return app
