import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { validateRequest } from '../_middleware/validateRequest';
import * as userService from './user.service';
import { Role } from '../_helpers/role';

const router = express.Router();

router.get('/',     getAll);
router.get('/:id',  getById);
router.post('/',    createSchema, create);
router.put('/:id',  updateSchema, update);
router.delete('/:id', _delete);

export { router };

function createSchema(req: Request, res: Response, next: NextFunction) {
  validateRequest(Joi.object({
    firstName:    Joi.string().required(),
    lastName:     Joi.string().required(),
    email:        Joi.string().email().required(),
    role:         Joi.string().valid(Role.Admin, Role.User).required(),
    passwordHash: Joi.string().min(6).required(),
  }))(req, res, next);
}

function updateSchema(req: Request, res: Response, next: NextFunction) {
  validateRequest(Joi.object({
    firstName:    Joi.string().empty(''),
    lastName:     Joi.string().empty(''),
    email:        Joi.string().email().empty(''),
    role:         Joi.string().valid(Role.Admin, Role.User).empty(''),
    passwordHash: Joi.string().min(6).empty(''),
  }))(req, res, next);
}

async function getAll(req: Request, res: Response, next: NextFunction) {
  try { res.json(await userService.getAll()); }
  catch (err) { next(err); }
}

async function getById(req: Request, res: Response, next: NextFunction) {
  try { res.json(await userService.getById(Number(req.params.id))); }
  catch (err) { next(err); }
}

async function create(req: Request, res: Response, next: NextFunction) {
  try { res.json(await userService.create(req.body)); }
  catch (err) { next(err); }
}

async function update(req: Request, res: Response, next: NextFunction) {
  try { res.json(await userService.update(Number(req.params.id), req.body)); }
  catch (err) { next(err); }
}

async function _delete(req: Request, res: Response, next: NextFunction) {
  try { res.json(await userService._delete(Number(req.params.id))); }
  catch (err) { next(err); }
}