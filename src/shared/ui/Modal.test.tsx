import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from './Modal';

describe('модальное окно', () => {
  it('не закрывается при выделении текста в поле ввода', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <Modal title="Редактирование" onClose={onClose}>
        <input aria-label="Название" defaultValue="Супермаркеты" />
      </Modal>,
    );
    const input = screen.getByLabelText<HTMLInputElement>('Название');
    await user.type(input, ' и кафе');
    input.setSelectionRange(0, input.value.length);
    fireEvent.pointerDown(input, { clientX: 10, clientY: 10, button: 0 });
    fireEvent.pointerUp(input, { clientX: 10, clientY: 10, button: 0 });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('закрывается только после нажатия и отпускания на тёмной области', () => {
    const onClose = vi.fn();
    render(
      <Modal title="Редактирование" onClose={onClose}>
        <input aria-label="Название" />
      </Modal>,
    );
    const dialog = screen.getByRole('dialog');
    vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue({
      left: 100,
      right: 500,
      top: 100,
      bottom: 500,
      width: 400,
      height: 400,
      x: 100,
      y: 100,
      toJSON: () => {},
    });
    fireEvent.pointerDown(dialog, { clientX: 1, clientY: 1, button: 0 });
    fireEvent.pointerUp(dialog, { clientX: 1, clientY: 1, button: 0 });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
