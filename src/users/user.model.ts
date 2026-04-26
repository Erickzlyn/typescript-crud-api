import { Model, DataTypes, Optional, Sequelize } from 'sequelize';
import { Role } from '../_helpers/role';

export interface UserAttributes {
  id:           number;
  firstName:    string;
  lastName:     string;
  email:        string;
  role:         Role;
  passwordHash: string;
}

type UserCreationAttributes = Optional<UserAttributes, 'id'>;

export class User
  extends Model<UserAttributes, UserCreationAttributes>
  implements UserAttributes {
  public id!:           number;
  public firstName!:    string;
  public lastName!:     string;
  public email!:        string;
  public role!:         Role;
  public passwordHash!: string;

  public static initModel(sequelize: Sequelize): typeof User {
    User.init({
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
      },
      firstName: {
        type: DataTypes.STRING,
        allowNull: false
      },
      lastName: {
        type: DataTypes.STRING,
        allowNull: false
      },
      email: {
        type: DataTypes.STRING,
        unique: true,
        allowNull: false
      },
      role: {
        type: DataTypes.ENUM(...Object.values(Role))
      },
      passwordHash: {
        type: DataTypes.STRING
      }
    }, {
      sequelize,
      defaultScope: {
        attributes: { exclude: ['passwordHash'] }
      }
    });
    return User;
  }
}