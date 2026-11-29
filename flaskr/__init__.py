import os

from flask import Flask

from . import db
from . import auth
from . import blog


def create_app(test_config=None):
    app = Flask(__name__, instance_relative_config=True)

    # На Netrun база в /data, локально — в instance
    if os.path.isdir('/data'):
        database = os.path.join('/data', 'flaskr.sqlite')
    else:
        database = os.path.join(app.instance_path, 'flaskr.sqlite')

    app.config.from_mapping(
        SECRET_KEY=os.environ.get('SECRET_KEY', 'dev'),
        DATABASE=database,
    )

    if test_config is None:
        app.config.from_pyfile('config.py', silent=True)
    else:
        app.config.from_mapping(test_config)

    os.makedirs(app.instance_path, exist_ok=True)

    @app.route('/hello')
    def hello():
        return 'Hello, World!'

    db.init_app(app)
    app.register_blueprint(auth.bp)
    app.register_blueprint(blog.bp)
    app.add_url_rule('/', endpoint='index')

    # Автосоздание таблиц при старте приложения
    with app.app_context():
        if not db.is_initialized():
            db.init_db()

    return app
